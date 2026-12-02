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

/** Customer: this customer's own sales orders (never drafts, never anyone else's). */
export async function listCustomerOrders(): Promise<OrderListItem[]> {
  const user = await requireRole("customer");
  await connection();
  if (!user.customerId) return [];
  const result = await query<Parameters<typeof toOrderListItem>[0]>(
    `SELECT ${ORDER_LIST_SELECT} ${ORDER_LIST_FROM}
      WHERE so.customer_id = $1 AND so.status <> 'draft'
      ORDER BY so.created_at DESC`,
    [user.customerId],
  );
  return result.rows.map((row) => toOrderListItem(row, "customer"));
}

/** Customer: one of their own orders without cost, margin or staff details (null otherwise). */
export async function getCustomerOrder(id: string): Promise<OrderDetail | null> {
  const user = await requireRole("customer");
  await connection();
  if (!user.customerId || !orderIdSchema.safeParse(id).success) return null;
  return loadOrderDetail(
    id,
    "so.customer_id = $2 AND so.status <> 'draft'",
    [user.customerId],
    "customer",
  );
}
