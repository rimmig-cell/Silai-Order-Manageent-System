import "server-only";

import { connection } from "next/server";

import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";

// PostgreSQL returns count/sum as strings (bigint/numeric); convert at the edge.
const n = (value: string | number | null | undefined) => Number(value ?? 0);

export async function getAdminStats() {
  await requireRole("admin");
  await connection();
  const result = await query<{
    products: string;
    seedlings: string;
    customers: string;
    farmers: string;
    quotations: string;
    approved_value: string | null;
  }>(`SELECT
        (SELECT count(*) FROM products WHERE is_active) AS products,
        (SELECT count(*) FROM products WHERE is_active AND category = 'seedling') AS seedlings,
        (SELECT count(*) FROM customers WHERE is_active) AS customers,
        (SELECT count(*) FROM customers WHERE is_active AND customer_type = 'contracted_farmer') AS farmers,
        (SELECT count(*) FROM quotations WHERE status <> 'draft') AS quotations,
        (SELECT sum(total_fils) FROM quotations WHERE status = 'approved') AS approved_value`);
  const row = result.rows[0];
  return {
    products: n(row?.products),
    seedlings: n(row?.seedlings),
    customers: n(row?.customers),
    farmers: n(row?.farmers),
    quotations: n(row?.quotations),
    approvedValueFils: n(row?.approved_value),
  };
}

export async function getUserStats() {
  const user = await requireRole("user");
  await connection();
  const result = await query<{
    drafts: string;
    submitted: string;
    approved: string;
    rejected: string;
    approved_value: string | null;
  }>(
    `SELECT
        count(*) FILTER (WHERE status = 'draft') AS drafts,
        count(*) FILTER (WHERE status = 'submitted') AS submitted,
        count(*) FILTER (WHERE status = 'approved') AS approved,
        count(*) FILTER (WHERE status = 'rejected') AS rejected,
        sum(total_fils) FILTER (WHERE status = 'approved') AS approved_value
       FROM quotations WHERE created_by = $1`,
    [user.id],
  );
  const row = result.rows[0];
  return {
    drafts: n(row?.drafts),
    submitted: n(row?.submitted),
    approved: n(row?.approved),
    rejected: n(row?.rejected),
    approvedValueFils: n(row?.approved_value),
  };
}

export async function getManagerStats() {
  await requireRole("manager");
  await connection();
  const result = await query<{
    pending: string;
    approved: string;
    rejected: string;
    pending_value: string | null;
    ready_for_order: string;
    orders_pending: string;
  }>(`SELECT
        count(*) FILTER (WHERE status = 'submitted') AS pending,
        count(*) FILTER (WHERE status = 'approved') AS approved,
        count(*) FILTER (WHERE status = 'rejected') AS rejected,
        sum(total_fils) FILTER (WHERE status = 'submitted') AS pending_value,
        count(*) FILTER (WHERE sales_order_eligible) AS ready_for_order,
        (SELECT count(*) FROM sales_orders WHERE status = 'pending_approval') AS orders_pending
       FROM quotations`);
  const row = result.rows[0];
  return {
    pending: n(row?.pending),
    approved: n(row?.approved),
    rejected: n(row?.rejected),
    pendingValueFils: n(row?.pending_value),
    readyForOrder: n(row?.ready_for_order),
    ordersPending: n(row?.orders_pending),
  };
}

/** Customer: counts for this customer's approved quotations only. */
export async function getCustomerStats() {
  const user = await requireRole("customer");
  if (!user.customerId) return { awaiting: 0, accepted: 0, rejected: 0 };
  await connection();
  const result = await query<{ awaiting: string; accepted: string; rejected: string }>(
    `SELECT
        count(*) FILTER (WHERE customer_response IS NULL) AS awaiting,
        count(*) FILTER (WHERE customer_response = 'accepted') AS accepted,
        count(*) FILTER (WHERE customer_response = 'rejected') AS rejected
       FROM quotations WHERE customer_id = $1 AND status = 'approved'`,
    [user.customerId],
  );
  const row = result.rows[0];
  return { awaiting: n(row?.awaiting), accepted: n(row?.accepted), rejected: n(row?.rejected) };
}
