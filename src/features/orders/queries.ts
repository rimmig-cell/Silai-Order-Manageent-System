import "server-only";

import { connection } from "next/server";

import {
  ORDER_LIST_FROM,
  ORDER_LIST_SELECT,
  loadOrderDetail,
  toOrderListItem,
} from "@/features/orders/load";
import { orderIdSchema } from "@/features/orders/schemas";
import type { OrderDetail, OrderListItem } from "@/features/orders/types";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";

/** Manager: sales orders awaiting a decision (oldest first), then decided ones (newest first). */
export async function listOrdersForReview(): Promise<OrderListItem[]> {
  await requireRole("manager");
  await connection();
  const result = await query<Parameters<typeof toOrderListItem>[0]>(
    `SELECT ${ORDER_LIST_SELECT} ${ORDER_LIST_FROM}
      WHERE so.status <> 'draft'
      ORDER BY (so.status = 'pending_approval') DESC,
               CASE WHEN so.status = 'pending_approval' THEN so.created_at END ASC,
               so.updated_at DESC`,
  );
  return result.rows.map((row) => toOrderListItem(row, "manager"));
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
