import "server-only";

import { connection } from "next/server";

import type { Contact } from "@/features/customers/contacts";
import { ownsCustomer } from "@/features/customers/ownership";
import { idSchema } from "@/features/customers/schemas";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";

/** User: the added contact people of one customer, oldest first. */
export async function listCustomerContacts(customerId: string): Promise<Contact[]> {
  const user = await requireRole("user");
  await connection();
  if (!idSchema.safeParse(customerId).success) return [];
  if (!(await ownsCustomer(user.id, customerId))) return [];
  const result = await query<Contact>(
    `SELECT id, name, role, phone, email, language FROM customer_contacts
      WHERE customer_id = $1 ORDER BY created_at, name`,
    [customerId],
  );
  return result.rows;
}
