import "server-only";

import { loadMessages } from "@/features/messages/load";
import type { ChatMessage } from "@/features/messages/types";
import { chatActivity, type SentQuotation } from "@/features/quotations/chat-activity";
import { CUSTOMER_RESPONSES } from "@/features/quotations/constants";
import { PAYMENT_STATUSES } from "@/features/payments/constants";
import { query } from "@/server/db/client";

const dubai = (column: string) =>
  `to_char(${column} AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD HH24:MI:SS')`;

type Row = {
  id: string;
  number: string;
  issue_date: string;
  valid_until: string;
  total_fils: number;
  approved_at: string;
  customer_response: string | null;
  responded_at: string | null;
  responded_name: string | null;
  comment: string | null;
  order_id: string | null;
  order_number: string | null;
  order_total: number | null;
  order_status: string | null;
  order_decided_at: string | null;
};

type PaymentRow = {
  id: string;
  sales_order_id: string;
  status: string;
  method: string;
  submitted_at: string;
  reviewed_at: string | null;
  note: string | null;
  receipt_number: string | null;
};

/**
 * Automatic messages for the quotations the signed-in sales user prepared for this customer.
 * Another user's quotations are never included. Cost and margin are never selected.
 */
async function loadActivity(userId: string, customerId: string): Promise<SentQuotation[]> {
  const quotations = await query<Row>(
    `SELECT q.id, q.number, to_char(q.issue_date, 'YYYY-MM-DD') AS issue_date,
            to_char(q.valid_until, 'YYYY-MM-DD') AS valid_until, q.total_fils,
            ${dubai("q.decided_at")} AS approved_at, q.customer_response,
            ${dubai("q.customer_responded_at")} AS responded_at,
            q.customer_responded_name AS responded_name, q.customer_comment AS comment,
            so.id AS order_id, so.number AS order_number, so.total_fils AS order_total,
            so.status AS order_status, ${dubai("so.decided_at")} AS order_decided_at
       FROM quotations q
       LEFT JOIN sales_orders so ON so.quotation_id = q.id AND so.status <> 'draft'
      WHERE q.created_by = $1 AND q.customer_id = $2 AND q.status = 'approved'
      ORDER BY q.decided_at DESC
      LIMIT 50`,
    [userId, customerId],
  );
  const orderIds = quotations.rows.flatMap((row) => (row.order_id ? [row.order_id] : []));
  const payments = await query<PaymentRow>(
    `SELECT id, sales_order_id, status, method, ${dubai("submitted_at")} AS submitted_at,
            ${dubai("coalesce(verified_at, updated_at)")} AS reviewed_at,
            coalesce(review_comment, failure_reason) AS note, receipt_number
       FROM payments WHERE sales_order_id = ANY($1::uuid[]) ORDER BY payments.submitted_at`,
    [orderIds],
  );

  return quotations.rows.map((row) => ({
    id: row.id,
    number: row.number,
    issueDate: row.issue_date,
    validUntil: row.valid_until,
    totalFils: row.total_fils,
    approvedAt: row.approved_at,
    response: CUSTOMER_RESPONSES.find((value) => value === row.customer_response) ?? null,
    respondedAt: row.responded_at,
    respondedName: row.responded_name,
    comment: row.comment,
    order:
      row.order_id && row.order_number
        ? {
            id: row.order_id,
            number: row.order_number,
            totalFils: row.order_total ?? 0,
            rejected: row.order_status === "rejected",
            approvedAt:
              row.order_status === "approved" || row.order_status === "paid"
                ? row.order_decided_at
                : null,
            rejectedAt: row.order_status === "rejected" ? row.order_decided_at : null,
          }
        : null,
    payments: payments.rows
      .filter((payment) => payment.sales_order_id === row.order_id)
      .map((payment) => ({
        id: payment.id,
        status: PAYMENT_STATUSES.find((value) => value === payment.status) ?? "failed",
        byCard: payment.method === "card",
        submittedAt: payment.submitted_at,
        reviewedAt: payment.reviewed_at,
        note: payment.note,
        receiptNumber: payment.receipt_number,
      })),
  }));
}

/**
 * The sales user's view of one customer's chat: typed messages plus everything the assistant sent.
 * Callers MUST have checked that `userId` is a signed-in sales user.
 */
export async function loadStaffThread(userId: string, customerId: string): Promise<ChatMessage[]> {
  const [messages, quotations, read] = await Promise.all([
    loadMessages(customerId),
    loadActivity(userId, customerId),
    query<{ read_at: string }>(
      `SELECT ${dubai("read_at")} AS read_at FROM chat_reads
        WHERE customer_id = $1 AND side = 'customer'`,
      [customerId],
    ),
  ]);
  const customerReadAt = read.rows[0]?.read_at ?? "";
  const automatic = chatActivity(quotations).map(({ sortAt, ...message }) => ({
    ...message,
    ...(message.from === "staff" ? { read: customerReadAt >= sortAt } : {}),
  }));
  // Stable sort: within the same minute each source keeps its own order.
  return [...automatic, ...messages].sort((a, b) => a.at.localeCompare(b.at));
}
