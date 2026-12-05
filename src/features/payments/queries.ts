import { orderInTeam } from "@/server/auth/team";
import type { Paged } from "@/lib/pagination";
import { queryPage } from "@/server/db/paginate";
import "server-only";

import { connection } from "next/server";

import {
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  type PaymentMethod,
  type PaymentStatus,
} from "@/features/payments/constants";
import { orderIdSchema, paymentIdSchema } from "@/features/payments/schemas";
import type { EvidenceFile, PaymentDetail, PaymentListItem } from "@/features/payments/types";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";

type ListRow = {
  id: string;
  number: string;
  order_id: string;
  order_number: string;
  customer_name: string;
  amount_fils: number;
  method: string;
  status: string;
  submitted_at: string;
  receipt_number: string | null;
  note: string | null;
};

type DetailRow = ListRow & {
  reference: string | null;
  cheque_date: string | null;
  simulated: boolean;
  submitted_by_name: string;
  verified_by_name: string | null;
  verified_at: string | null;
  review_comment: string | null;
};

type EvidenceRow = { id: string; filename: string; content_type: string; size_bytes: number };

const LIST_SELECT = `
  p.id, p.number, p.sales_order_id AS order_id, so.number AS order_number,
  c.name AS customer_name, p.amount_fils, p.method, p.status,
  to_char(p.submitted_at AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD HH24:MI') AS submitted_at,
  p.receipt_number, coalesce(p.failure_reason, p.review_comment) AS note`;

const LIST_FROM = `
  FROM payments p
  JOIN sales_orders so ON so.id = p.sales_order_id
  JOIN customers c ON c.id = p.customer_id`;

function isMethod(value: string): value is PaymentMethod {
  return (PAYMENT_METHODS as readonly string[]).includes(value);
}

function isStatus(value: string): value is PaymentStatus {
  return (PAYMENT_STATUSES as readonly string[]).includes(value);
}

function toListItem(row: ListRow): PaymentListItem {
  return {
    id: row.id,
    number: row.number,
    orderId: row.order_id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    amountFils: row.amount_fils,
    method: isMethod(row.method) ? row.method : "card",
    status: isStatus(row.status) ? row.status : "failed",
    submittedAt: row.submitted_at,
    receiptNumber: row.receipt_number,
    note: row.note,
  };
}

/** Customer: payment attempts for one of THEIR OWN orders (newest first). */
export async function listPaymentsForCustomerOrder(orderId: string): Promise<PaymentListItem[]> {
  const user = await requireRole("customer");
  await connection();
  if (!user.customerId || !orderIdSchema.safeParse(orderId).success) return [];
  const result = await query<ListRow>(
    `SELECT ${LIST_SELECT} ${LIST_FROM}
      WHERE p.sales_order_id = $1 AND p.customer_id = $2 ORDER BY p.submitted_at DESC`,
    [orderId, user.customerId],
  );
  return result.rows.map(toListItem);
}

/** Manager: payment attempts for an order (read-only). */
export async function listPaymentsForOrderAsManager(orderId: string): Promise<PaymentListItem[]> {
  const manager = await requireRole("manager");
  await connection();
  if (!orderIdSchema.safeParse(orderId).success) return [];
  const result = await query<ListRow>(
    `SELECT ${LIST_SELECT} ${LIST_FROM}
      WHERE p.sales_order_id = $1 AND ${orderInTeam("p.sales_order_id", 2)}
      ORDER BY p.submitted_at DESC`,
    [orderId, manager.id],
  );
  return result.rows.map(toListItem);
}

/** Manager: one page of payments: awaiting verification (oldest first) or history (newest first). */
export async function listPaymentsForReview(
  group: "pending" | "history",
  page: number,
): Promise<Paged<PaymentListItem>> {
  const manager = await requireRole("manager");
  await connection();
  const { rows, info } = await queryPage<ListRow>(
    `SELECT ${LIST_SELECT} ${LIST_FROM}
      WHERE (p.status = 'pending_verification') = $1 AND ${orderInTeam("p.sales_order_id", 2)}
      ORDER BY CASE WHEN p.status = 'pending_verification' THEN p.submitted_at END ASC,
               p.submitted_at DESC,
               p.number DESC`,
    [group === "pending", manager.id],
    page,
  );
  return { items: rows.map(toListItem), info };
}

/** Manager: one payment with its evidence files (null for unknown ids). */
export async function getPaymentForReview(id: string): Promise<PaymentDetail | null> {
  const manager = await requireRole("manager");
  await connection();
  if (!paymentIdSchema.safeParse(id).success) return null;

  const result = await query<DetailRow>(
    `SELECT ${LIST_SELECT}, p.reference, to_char(p.cheque_date, 'YYYY-MM-DD') AS cheque_date,
            p.simulated, us.full_name AS submitted_by_name, uv.full_name AS verified_by_name,
            to_char(p.verified_at AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD HH24:MI') AS verified_at,
            p.review_comment
       ${LIST_FROM}
       JOIN users us ON us.id = p.submitted_by
       LEFT JOIN users uv ON uv.id = p.verified_by
      WHERE p.id = $1 AND ${orderInTeam("p.sales_order_id", 2)}`,
    [id, manager.id],
  );
  const row = result.rows[0];
  if (!row) return null;

  const evidence = await query<EvidenceRow>(
    `SELECT id, filename, content_type, size_bytes FROM payment_evidence
      WHERE payment_id = $1 ORDER BY created_at`,
    [id],
  );

  return {
    ...toListItem(row),
    reference: row.reference,
    chequeDate: row.cheque_date,
    simulated: row.simulated,
    submittedByName: row.submitted_by_name,
    verifiedByName: row.verified_by_name,
    verifiedAt: row.verified_at,
    reviewComment: row.review_comment,
    evidence: evidence.rows.map((file): EvidenceFile => ({
      id: file.id,
      filename: file.filename,
      contentType: file.content_type,
      sizeBytes: file.size_bytes,
    })),
  };
}

export async function getPaymentStats() {
  const manager = await requireRole("manager");
  await connection();
  const result = await query<{
    pending: string;
    pending_value: string | null;
    verified: string;
    verified_value: string | null;
    problems: string;
  }>(
    `SELECT
        count(*) FILTER (WHERE status = 'pending_verification') AS pending,
        sum(amount_fils) FILTER (WHERE status = 'pending_verification') AS pending_value,
        count(*) FILTER (WHERE status = 'verified') AS verified,
        sum(amount_fils) FILTER (WHERE status = 'verified') AS verified_value,
        count(*) FILTER (WHERE status IN ('rejected', 'failed')) AS problems
       FROM payments p
      WHERE ${orderInTeam("p.sales_order_id", 1)}`,
    [manager.id],
  );
  const row = result.rows[0];
  return {
    pending: Number(row?.pending ?? 0),
    pendingValueFils: Number(row?.pending_value ?? 0),
    verified: Number(row?.verified ?? 0),
    verifiedValueFils: Number(row?.verified_value ?? 0),
    problems: Number(row?.problems ?? 0),
  };
}
