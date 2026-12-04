import "server-only";

import { connection } from "next/server";

import { loadOrderDetail } from "@/features/orders/load";
import { orderIdSchema } from "@/features/orders/schemas";
import type { OrderDetail } from "@/features/orders/types";
import { requireRole } from "@/server/auth/session";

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
