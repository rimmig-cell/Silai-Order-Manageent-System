"use server";

import { orderInTeam } from "@/server/auth/team";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  CARD_SCENARIOS,
  PAYMENT_METHOD_LABELS,
  type OfflineMethod,
} from "@/features/payments/constants";
import {
  cardPaymentSchema,
  offlinePaymentSchema,
  orderIdSchema,
  paymentDecisionSchema,
  paymentIdSchema,
} from "@/features/payments/schemas";
import { containsCardNumber } from "@/lib/card-guard";
import { todayInDubai } from "@/lib/date";
import { checkEvidence, safeEvidenceName } from "@/lib/uploads";
import { fieldErrorsFromIssues } from "@/lib/zod";
import { requireRole } from "@/server/auth/session";
import { query, withTransaction } from "@/server/db/client";
import { isUniqueViolation } from "@/server/db/errors";
import { addOrderEvent } from "@/server/orders/create-sales-order";
import type { ActionState } from "@/types/action-state";

import type { PoolClient } from "pg";

const GENERIC_ERROR = "Something went wrong with the payment. Please try again.";
const LIVE_PAYMENT = "A payment for this order is already in progress or completed.";
const NO_CARD_DATA =
  "For your safety, do not enter card details. This checkout is a simulated demo and never accepts real card numbers.";

/** Receipt numbers are assigned by the database when a payment is verified. */
const RECEIPT_NUMBER_SQL = `'RCT-' || to_char(now() AT TIME ZONE 'Asia/Dubai', 'YYYY') || '-' || lpad(nextval('receipt_number_seq')::text, 4, '0')`;

type LockedOrder = { id: string; number: string; total_fils: number };

/** Locks the customer's own APPROVED order so two payments cannot be started at once. */
async function lockPayableOrder(
  client: PoolClient,
  orderId: string,
  customerId: string,
): Promise<LockedOrder | null> {
  const result = await client.query<LockedOrder>(
    `SELECT id, number, total_fils FROM sales_orders
      WHERE id = $1 AND customer_id = $2 AND status = 'approved' FOR UPDATE`,
    [orderId, customerId],
  );
  return result.rows[0] ?? null;
}

function revalidateOrder(orderId: string) {
  revalidatePath(`/customer/orders/${orderId}`);
  revalidatePath("/manager/payments");
  revalidatePath("/manager/orders");
}

/**
 * Customer: pay by card through the SIMULATED Stripe-style checkout.
 * Nothing about a card is read, processed or stored: the form submits only the chosen test
 * outcome. Success is confirmed instantly by the simulated gateway; a decline or insufficient-funds
 * result is recorded as a failed attempt and the customer can try again.
 */
export async function payByCardAction(
  orderId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("customer");
  if (!user.customerId || !orderIdSchema.safeParse(orderId).success) {
    return { status: "error", message: "Order not found." };
  }
  const customerId = user.customerId;

  // Defence in depth: refuse anything that looks like a real card number.
  for (const [, value] of formData.entries()) {
    if (typeof value === "string" && containsCardNumber(value)) {
      return { status: "error", message: NO_CARD_DATA };
    }
  }

  const parsed = cardPaymentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", message: "Choose a test scenario for the simulated payment." };
  }
  const { outcome } = parsed.data;
  const succeeded = outcome === "succeeded";
  const failureReason = CARD_SCENARIOS[outcome].failureReason;
  const actor = { id: user.id, name: user.fullName, role: "customer" } as const;
  const gateway = { id: null, name: "Stripe (simulated demo)", role: "system" } as const;

  try {
    const result = await withTransaction(async (client) => {
      const order = await lockPayableOrder(client, orderId, customerId);
      if (!order) return "unavailable" as const;

      const inserted = await client.query<{ id: string }>(
        `INSERT INTO payments
           (sales_order_id, customer_id, amount_fils, method, status, simulated, card_outcome,
            failure_reason, submitted_by, verified_at, receipt_number)
         VALUES ($1, $2, $3, 'card', $4::payment_status, true, $5, $6, $7,
                 CASE WHEN $4 = 'verified' THEN now() END,
                 CASE WHEN $4 = 'verified' THEN ${RECEIPT_NUMBER_SQL} END)
         RETURNING id`,
        [
          order.id,
          customerId,
          order.total_fils,
          succeeded ? "verified" : "failed",
          outcome,
          failureReason,
          user.id,
        ],
      );
      if (!inserted.rows[0]) return "unavailable" as const;

      await addOrderEvent(
        client,
        order.id,
        "payment_submitted",
        actor,
        "Paid by card (simulated demo)",
      );
      if (succeeded) {
        await addOrderEvent(
          client,
          order.id,
          "payment_verified",
          gateway,
          "Confirmed by the simulated gateway",
        );
        await client.query(
          "UPDATE sales_orders SET status = 'paid', updated_at = now() WHERE id = $1",
          [order.id],
        );
        await addOrderEvent(
          client,
          order.id,
          "paid",
          { id: null, name: "System", role: "system" },
          null,
        );
      } else {
        await addOrderEvent(client, order.id, "payment_failed", gateway, failureReason);
      }
      return succeeded ? ("paid" as const) : ("failed" as const);
    });

    if (result === "unavailable") return { status: "error", message: LIVE_PAYMENT };
    if (result === "failed") {
      return {
        status: "error",
        message: `${failureReason} No money was taken. You can try again.`,
      };
    }
  } catch (error) {
    if (isUniqueViolation(error)) return { status: "error", message: LIVE_PAYMENT };
    console.error("payByCard failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: GENERIC_ERROR };
  }

  revalidateOrder(orderId);
  redirect(`/customer/orders/${orderId}`);
}

/**
 * Customer: submit a bank transfer, cheque or PDC with proof of payment.
 * The evidence file is checked by its real content (PDF / PNG / JPEG, up to 5 MB) and stored in
 * PostgreSQL. The payment then waits for the Manager to verify it.
 */
export async function submitOfflinePaymentAction(
  orderId: string,
  method: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("customer");
  if (!user.customerId || !orderIdSchema.safeParse(orderId).success) {
    return { status: "error", message: "Order not found." };
  }
  const customerId = user.customerId;

  const parsed = offlinePaymentSchema(todayInDubai()).safeParse({
    method,
    reference: formData.get("reference") ?? "",
    chequeDate: formData.get("chequeDate") ?? "",
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFromIssues(parsed.error) };
  }
  const details = parsed.data;

  if (containsCardNumber(details.reference, 15)) {
    return {
      status: "error",
      fieldErrors: {
        reference: [
          "That looks like a card number. Enter only the bank reference or cheque number, never card details.",
        ],
      },
    };
  }

  const file = formData.get("evidence");
  if (!(file instanceof File) || file.size === 0) {
    return {
      status: "error",
      fieldErrors: { evidence: ["Upload proof of payment (a PDF, PNG or JPEG file)."] },
    };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { status: "error", fieldErrors: { evidence: ["The file is larger than 5 MB."] } };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = checkEvidence(bytes);
  if (!check.ok) return { status: "error", fieldErrors: { evidence: [check.message] } };
  const filename = safeEvidenceName(file.name, check.type);
  const offline: OfflineMethod = details.method;
  const actor = { id: user.id, name: user.fullName, role: "customer" } as const;

  try {
    const created = await withTransaction(async (client) => {
      const order = await lockPayableOrder(client, orderId, customerId);
      if (!order) return false;

      const inserted = await client.query<{ id: string }>(
        `INSERT INTO payments
           (sales_order_id, customer_id, amount_fils, method, status, reference, cheque_date, submitted_by)
         VALUES ($1, $2, $3, $4, 'pending_verification', $5, $6, $7)
         RETURNING id`,
        [
          order.id,
          customerId,
          order.total_fils,
          offline,
          details.reference,
          details.chequeDate,
          user.id,
        ],
      );
      const paymentId = inserted.rows[0]?.id;
      if (!paymentId) return false;

      await client.query(
        `INSERT INTO payment_evidence (payment_id, filename, content_type, size_bytes, data, uploaded_by)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [paymentId, filename, check.type, bytes.length, Buffer.from(bytes), user.id],
      );
      await addOrderEvent(
        client,
        order.id,
        "payment_submitted",
        actor,
        `${PAYMENT_METHOD_LABELS[offline]} submitted (reference ${details.reference}). Awaiting verification by the Manager.`,
      );
      return true;
    });
    if (!created) return { status: "error", message: LIVE_PAYMENT };
  } catch (error) {
    if (isUniqueViolation(error)) return { status: "error", message: LIVE_PAYMENT };
    console.error("submitOfflinePayment failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: GENERIC_ERROR };
  }

  revalidateOrder(orderId);
  redirect(`/customer/orders/${orderId}`);
}

/**
 * Manager: verify or reject a payment that is awaiting verification.
 * The UPDATE only succeeds while the payment is still 'pending_verification', so it is decided
 * exactly once. Verifying issues a receipt number and marks the order as paid.
 */
export async function reviewPaymentAction(
  paymentId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const reviewer = await requireRole("manager");

  if (!paymentIdSchema.safeParse(paymentId).success) {
    return { status: "error", message: "Payment not found." };
  }
  const parsed = paymentDecisionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFromIssues(parsed.error) };
  }
  const { decision, comment } = parsed.data;
  const verifying = decision === "verify";
  const actor = { id: reviewer.id, name: reviewer.fullName, role: "manager" } as const;

  try {
    const outcome = await withTransaction(async (client) => {
      const updated = await client.query<{ sales_order_id: string; number: string }>(
        `UPDATE payments
            SET status = $2::payment_status, verified_by = $3, verified_at = now(), review_comment = $4,
                receipt_number = CASE WHEN $2 = 'verified' THEN ${RECEIPT_NUMBER_SQL} END,
                updated_at = now()
          WHERE id = $1 AND status = 'pending_verification'
            AND ${orderInTeam("payments.sales_order_id", 3)}
          RETURNING sales_order_id, number`,
        [paymentId, verifying ? "verified" : "rejected", reviewer.id, comment],
      );
      const row = updated.rows[0];
      if (!row) return null;

      if (verifying) {
        await addOrderEvent(client, row.sales_order_id, "payment_verified", actor, comment);
        await client.query(
          "UPDATE sales_orders SET status = 'paid', updated_at = now() WHERE id = $1 AND status = 'approved'",
          [row.sales_order_id],
        );
        await addOrderEvent(
          client,
          row.sales_order_id,
          "paid",
          { id: null, name: "System", role: "system" },
          null,
        );
      } else {
        await addOrderEvent(client, row.sales_order_id, "payment_rejected", actor, comment);
      }
      return row.sales_order_id;
    });

    if (!outcome) {
      const mine = await query(
        `SELECT 1 FROM payments WHERE id = $1 AND ${orderInTeam("payments.sales_order_id", 2)}`,
        [paymentId, reviewer.id],
      );
      const message = mine.rowCount
        ? "This payment has already been reviewed."
        : "Payment not found.";
      return { status: "error", message };
    }
    revalidateOrder(outcome);
  } catch (error) {
    console.error("reviewPayment failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: GENERIC_ERROR };
  }

  redirect(`/manager/payments/${paymentId}`);
}
