import "server-only";

import { randomBytes } from "node:crypto";

import { hashPassword } from "@/server/auth/password";
import { query } from "@/server/db/client";

/** Demo mode switch: the same flag that controls the one-click demo logins. */
export function isDemoLoginEnabled(): boolean {
  return process.env.DEMO_LOGIN_ENABLED !== "false";
}

export type CustomerChoice = { id: string; code: string; name: string };

/** Active customers for the login dropdown (only used while demo login is enabled). */
export async function listCustomersForLogin(): Promise<CustomerChoice[]> {
  const result = await query<CustomerChoice>(
    "SELECT id, code, name FROM customers WHERE is_active ORDER BY name",
  );
  return result.rows;
}

type CustomerRow = {
  code: string;
  name: string;
  contact_person: string | null;
  user_id: string | null;
  user_active: boolean | null;
};

/**
 * Finds the login linked to a customer, creating one the first time (demo mode). The new login
 * gets a random password nobody knows, so it can only be reached through the demo picker.
 * Returns null if the customer is missing/inactive or its login is disabled.
 */
export async function ensureCustomerLogin(customerId: string): Promise<{ userId: string } | null> {
  const found = await query<CustomerRow>(
    `SELECT c.code, c.name, c.contact_person, u.id AS user_id, u.is_active AS user_active
       FROM customers c LEFT JOIN users u ON u.customer_id = c.id
      WHERE c.id = $1 AND c.is_active`,
    [customerId],
  );
  const row = found.rows[0];
  if (!row) return null;
  if (row.user_id) return row.user_active ? { userId: row.user_id } : null;

  const email = `${row.code.toLowerCase()}@customers.demo.silal.example`;
  const inserted = await query<{ id: string }>(
    `INSERT INTO users (email, full_name, role, password_hash, customer_id)
     VALUES ($1, $2, 'customer', $3, $4)
     ON CONFLICT DO NOTHING
     RETURNING id`,
    [
      email,
      row.contact_person ?? row.name,
      hashPassword(randomBytes(24).toString("hex")),
      customerId,
    ],
  );
  if (inserted.rows[0]) return { userId: inserted.rows[0].id };

  // Another request created it at the same moment.
  const again = await query<{ id: string }>(
    "SELECT id FROM users WHERE customer_id = $1 AND is_active",
    [customerId],
  );
  return again.rows[0] ? { userId: again.rows[0].id } : null;
}
