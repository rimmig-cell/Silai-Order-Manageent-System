import "server-only";

import { connection } from "next/server";

import {
  ORDER_LIST_FROM,
  ORDER_LIST_SELECT,
  loadOrderDetail,
  toOrderListItem,
} from "@/features/orders/load";
import { customerIdSchema } from "@/features/messages/schemas";
import { orderIdSchema } from "@/features/orders/schemas";
import type { OrderDetail, OrderListItem } from "@/features/orders/types";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";

/** Manager: sales orders awaiting a decision (newest first), then decided ones (newest first). */
export async function listOrdersForReview(): Promise<OrderListItem[]> {
  await requireRole("manager");
  await connection();
  const result = await query<Parameters<typeof toOrderListItem>[0]>(
    `SELECT ${ORDER_LIST_SELECT} ${ORDER_LIST_FROM}
      WHERE so.status <> 'draft'
      ORDER BY (so.status = 'pending_approval') DESC,
               CASE WHEN so.status = 'pending_approval' THEN so.created_at END DESC,
               so.updated_at DESC,
               so.number DESC`,
  );
  return result.rows.map((row) => toOrderListItem(row, "manager"));
}

/**
 * User: a customer's order history, newest first. Read-only and without cost or margin
 * (those stay Manager-only), so the "customer" audience is used for the redaction.
 */
export async function listOrdersForCustomer(customerId: string): Promise<OrderListItem[]> {
  await requireRole("user");
  await connection();
  if (!customerIdSchema.safeParse(customerId).success) return [];
  const result = await query<Parameters<typeof toOrderListItem>[0]>(
    `SELECT ${ORDER_LIST_SELECT} ${ORDER_LIST_FROM}
      WHERE so.customer_id = $1 AND so.status <> 'draft'
      ORDER BY so.created_at DESC`,
    [customerId],
  );
  return result.rows.map((row) => toOrderListItem(row, "customer"));
}

/** Manager: one order with cost, margin and history (null for unknown ids). */
export async function getOrderForReview(id: string): Promise<OrderDetail | null> {
  await requireRole("manager");
  await connection();
  if (!orderIdSchema.safeParse(id).success) return null;
  return loadOrderDetail(id, "so.status <> 'draft'", [], "manager");
}

export async function countOrdersAwaitingApproval(): Promise<number> {
  await requireRole("manager");
  await connection();
  const result = await query<{ n: string }>(
    "SELECT count(*) AS n FROM sales_orders WHERE status = 'pending_approval'",
  );
  return Number(result.rows[0]?.n ?? 0);
}
