import "server-only";

import { query } from "@/server/db/client";

/**
 * The role hierarchy's rule for customers: a sales user may only see and act on customers that
 * belong to them. Use in every user-facing read or write of one customer.
 */
export async function ownsCustomer(userId: string, customerId: string): Promise<boolean> {
  const result = await query(
    `SELECT 1 FROM customers c JOIN customer_owners o ON o.customer_id = c.id
      WHERE c.id = $1 AND o.user_id = $2 AND c.is_active`,
    [customerId, userId],
  );
  return (result.rowCount ?? 0) > 0;
}

/** Whether `userId` is an active sales user that customers can be assigned to. */
export async function isActiveSalesUser(userId: string): Promise<boolean> {
  const result = await query("SELECT 1 FROM users WHERE id = $1 AND role = 'user' AND is_active", [
    userId,
  ]);
  return (result.rowCount ?? 0) > 0;
}
