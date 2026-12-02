"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { MAX_TOTAL_FILS, type CustomerResponse } from "@/features/quotations/constants";
import {
  customerResponseSchema,
  decisionSchema,
  quotationFormToRaw,
  quotationIdSchema,
  quotationSchema,
} from "@/features/quotations/schemas";
import { calculateTotals, unitPriceFils } from "@/lib/pricing";
import { fieldErrorsFromIssues } from "@/lib/zod";
import { requireRole, type SessionUser } from "@/server/auth/session";
import { createSalesOrderFromQuotation } from "@/server/orders/create-sales-order";
import { query, withTransaction } from "@/server/db/client";
import type { ActionState } from "@/types/action-state";

const GENERIC_ERROR = "Something went wrong saving the quotation. Please try again.";

type ProductRow = {
  id: string;
  sku: string;
  name: string;
  unit: string;
  category: "seed" | "seedling";
  selling_price_fils: number;
  selling_price_transport_fils: number | null;
};

/**
 * Creates a quotation as a draft or submits it straight away.
 * Prices, delivery charge, VAT and totals are always recomputed here from the database;
 * nothing price-related is trusted from the browser.
 */
export async function createQuotationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("user");

  const parsed = quotationSchema.safeParse(quotationFormToRaw(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFromIssues(parsed.error) };
  }
  const input = parsed.data;

  let quotationId: string;
  try {
    const customer = await query<{ id: string }>(
      "SELECT id FROM customers WHERE id = $1 AND is_active",
      [input.customerId],
    );
    if (customer.rowCount === 0) {
      return { status: "error", fieldErrors: { customerId: ["Choose an active customer."] } };
    }

    const delivery = await query<{ charge_fils: number }>(
      "SELECT charge_fils FROM delivery_methods WHERE code = $1",
      [input.deliveryMethod],
    );
    const deliveryRow = delivery.rows[0];
    if (!deliveryRow) {
      return { status: "error", fieldErrors: { deliveryMethod: ["Choose a delivery method."] } };
    }

    const productIds = input.items.map((item) => item.productId);
    const products = await query<ProductRow>(
      `SELECT id, sku, name, unit, category, selling_price_fils, selling_price_transport_fils
         FROM products WHERE id = ANY($1::uuid[]) AND is_active`,
      [productIds],
    );
    const byId = new Map(products.rows.map((row) => [row.id, row]));

    const lines: { product: ProductRow; quantity: number; unitPriceFils: number }[] = [];
    for (const [index, item] of input.items.entries()) {
      const product = byId.get(item.productId);
      if (!product) {
        return {
          status: "error",
          fieldErrors: { [`items.${index}.productId`]: ["This product is no longer available."] },
        };
      }
      lines.push({
        product,
        quantity: item.quantity,
        unitPriceFils: unitPriceFils(
          {
            category: product.category,
            sellingFils: product.selling_price_fils,
            sellingTransportFils: product.selling_price_transport_fils,
          },
          input.deliveryMethod,
        ),
      });
    }

    const totals = calculateTotals(lines, deliveryRow.charge_fils);
    if (totals.totalFils > MAX_TOTAL_FILS) {
      return {
        status: "error",
        message: "This quotation total is too large. Reduce the quantities.",
      };
    }

    quotationId = await withTransaction(async (client) => {
      const inserted = await client.query<{ id: string }>(
        `INSERT INTO quotations
           (customer_id, created_by, delivery_method, status, notes,
            subtotal_fils, delivery_charge_fils, vat_fils, total_fils, submitted_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id`,
        [
          input.customerId,
          user.id,
          input.deliveryMethod,
          input.intent === "submit" ? "submitted" : "draft",
          input.notes,
          totals.subtotalFils,
          totals.deliveryChargeFils,
          totals.vatFils,
          totals.totalFils,
          input.intent === "submit" ? new Date() : null,
        ],
      );
      const id = inserted.rows[0].id;

      for (const [index, line] of lines.entries()) {
        await client.query(
          `INSERT INTO quotation_items
             (quotation_id, product_id, position, sku, name, unit, quantity, unit_price_fils, line_total_fils)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            id,
            line.product.id,
            index,
            line.product.sku,
            line.product.name,
            line.product.unit,
            line.quantity,
            line.unitPriceFils,
            totals.lineTotals[index],
          ],
        );
      }
      return id;
    });
  } catch (error) {
    console.error("createQuotation failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: GENERIC_ERROR };
  }

  revalidatePath("/user/quotations");
  redirect(`/user/quotations/${quotationId}`);
}

/**
 * Manager: approve or reject a submitted quotation.
 * The UPDATE only succeeds while the status is still 'submitted', so a quotation can be
 * decided exactly once even if two managers act at the same time. Approval also requires the
 * 5-day validity to still be running; an expired quotation can still be rejected.
 */
export async function decideQuotationAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const manager = await requireRole("manager");

  if (!quotationIdSchema.safeParse(id).success) {
    return { status: "error", message: "Quotation not found." };
  }
  const parsed = decisionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFromIssues(parsed.error) };
  }
  const { decision, comment } = parsed.data;
  const approving = decision === "approve";

  try {
    const result = await query(
      `UPDATE quotations
          SET status = $3, decided_by = $4, decided_at = now(), decision_comment = $5,
              updated_at = now()
        WHERE id = $1 AND status = 'submitted'
          AND (NOT $2::boolean OR valid_until >= (now() AT TIME ZONE 'Asia/Dubai')::date)`,
      [id, approving, approving ? "approved" : "rejected", manager.id, comment],
    );

    if (result.rowCount === 0) {
      const current = await query<{ status: string }>(
        "SELECT status FROM quotations WHERE id = $1 AND status <> 'draft'",
        [id],
      );
      const status = current.rows[0]?.status;
      if (!status) return { status: "error", message: "Quotation not found." };
      if (status !== "submitted") {
        return { status: "error", message: "This quotation has already been decided." };
      }
      return {
        status: "error",
        message: "This quotation has expired and can no longer be approved. You can reject it.",
      };
    }
  } catch (error) {
    console.error("decideQuotation failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: GENERIC_ERROR };
  }

  revalidatePath("/manager/quotations");
  revalidatePath(`/manager/quotations/${id}`);
  revalidatePath("/user/quotations");
  redirect(`/manager/quotations/${id}`);
}

type RespondResult =
  | {
      ok: true;
      response: CustomerResponse;
      name: string;
      at: string;
      eligible: boolean;
      /** The sales order created because the customer accepted (null when rejecting). */
      orderNumber: string | null;
    }
  | { ok: false; message: string };

/**
 * Records a customer's accept/reject for one of THEIR OWN approved quotations.
 * The UPDATE only succeeds for the customer's own approved quotation that has no response yet,
 * so a response is final and nobody can answer for another customer. Accepting also requires the
 * 5-day validity to still be running (rejecting is always allowed). The responder's name and the
 * time are stored with the decision; `sales_order_eligible` is a generated column in the database.
 * When the customer ACCEPTS, the sales order is created in the SAME transaction and sent to the
 * Manager: if creating the order fails, the acceptance is rolled back too.
 */
async function recordCustomerResponse(
  user: SessionUser,
  id: string,
  input: { response: "accept" | "reject"; comment: string | null },
): Promise<RespondResult> {
  if (!user.customerId) return { ok: false, message: "Quotation not found." };
  const customerId = user.customerId;
  const accepting = input.response === "accept";

  try {
    const outcome = await withTransaction(async (client) => {
      const result = await client.query<{
        customer_response: CustomerResponse;
        customer_responded_name: string;
        at: string;
        sales_order_eligible: boolean;
      }>(
        `UPDATE quotations
            SET customer_response = $3, customer_responded_by = $4, customer_responded_name = $5,
                customer_responded_at = now(), customer_comment = $6, updated_at = now()
          WHERE id = $1 AND customer_id = $2 AND status = 'approved' AND customer_response IS NULL
            AND (NOT $7::boolean OR valid_until >= (now() AT TIME ZONE 'Asia/Dubai')::date)
          RETURNING customer_response, customer_responded_name, sales_order_eligible,
                    to_char(customer_responded_at AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD HH24:MI') AS at`,
        [
          id,
          customerId,
          accepting ? "accepted" : "rejected",
          user.id,
          user.fullName,
          input.comment,
          accepting,
        ],
      );
      const row = result.rows[0];
      if (!row) return null;

      let orderNumber: string | null = null;
      if (accepting) {
        const order = await createSalesOrderFromQuotation(client, id, {
          id: user.id,
          name: user.fullName,
          role: "customer",
        });
        orderNumber = order?.number ?? null;
      }
      return { row, orderNumber };
    });

    if (outcome) {
      return {
        ok: true,
        response: outcome.row.customer_response,
        name: outcome.row.customer_responded_name,
        at: outcome.row.at,
        eligible: outcome.row.sales_order_eligible,
        orderNumber: outcome.orderNumber,
      };
    }

    const current = await query<{ customer_response: string | null }>(
      "SELECT customer_response FROM quotations WHERE id = $1 AND customer_id = $2 AND status = 'approved'",
      [id, customerId],
    );
    const existing = current.rows[0];
    if (!existing) return { ok: false, message: "Quotation not found." };
    if (existing.customer_response) {
      return { ok: false, message: "You have already responded to this quotation." };
    }
    return {
      ok: false,
      message: "This quotation has expired and can no longer be accepted. You can still reject it.",
    };
  } catch (error) {
    console.error("recordCustomerResponse failed:", error instanceof Error ? error.message : error);
    return { ok: false, message: GENERIC_ERROR };
  }
}
function revalidateAfterResponse(id: string) {
  revalidatePath("/customer");
  revalidatePath("/customer/quotations");
  revalidatePath(`/customer/quotations/${id}`);
  revalidatePath("/user/quotations");
  revalidatePath("/manager/quotations");
  revalidatePath("/manager/orders");
}

/** Customer (detail page form): accept or reject an approved quotation, then return to it. */
export async function respondToQuotationAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("customer");

  if (!quotationIdSchema.safeParse(id).success) {
    return { status: "error", message: "Quotation not found." };
  }
  const parsed = customerResponseSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFromIssues(parsed.error) };
  }

  const result = await recordCustomerResponse(user, id, parsed.data);
  if (!result.ok) return { status: "error", message: result.message };

  revalidateAfterResponse(id);
  redirect(`/customer/quotations/${id}`);
}

/** Customer (chat): same rules as the form, but returns the outcome so the chat can reply. */
export async function respondInChatAction(
  id: string,
  response: string,
  comment: string | null,
): Promise<RespondResult> {
  const user = await requireRole("customer");

  if (!quotationIdSchema.safeParse(id).success)
    return { ok: false, message: "Quotation not found." };
  const parsed = customerResponseSchema.safeParse({ response, comment: comment ?? undefined });
  if (!parsed.success) return { ok: false, message: "Please choose accept or reject." };

  const result = await recordCustomerResponse(user, id, parsed.data);
  if (result.ok) revalidateAfterResponse(id);
  return result;
}
/** Submit one of the user's own draft quotations for manager approval (only while still valid). */
export async function submitQuotationAction(formData: FormData): Promise<void> {
  const user = await requireRole("user");

  const id = quotationIdSchema.safeParse(formData.get("id"));
  if (!id.success) return;

  try {
    await query(
      `UPDATE quotations
          SET status = 'submitted', submitted_at = now(), updated_at = now()
        WHERE id = $1 AND created_by = $2 AND status = 'draft'
          AND valid_until >= (now() AT TIME ZONE 'Asia/Dubai')::date`,
      [id.data, user.id],
    );
  } catch (error) {
    console.error("submitQuotation failed:", error instanceof Error ? error.message : error);
    return;
  }
  revalidatePath("/user/quotations");
  revalidatePath(`/user/quotations/${id.data}`);
}

/** Delete one of the user's own drafts. Submitted quotations cannot be deleted. */
export async function deleteDraftAction(formData: FormData): Promise<void> {
  const user = await requireRole("user");

  const id = quotationIdSchema.safeParse(formData.get("id"));
  if (!id.success) return;

  try {
    await query("DELETE FROM quotations WHERE id = $1 AND created_by = $2 AND status = 'draft'", [
      id.data,
      user.id,
    ]);
  } catch (error) {
    console.error("deleteDraft failed:", error instanceof Error ? error.message : error);
    return;
  }
  revalidatePath("/user/quotations");
  redirect("/user/quotations");
}
