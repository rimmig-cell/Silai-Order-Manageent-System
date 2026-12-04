import "server-only";

import { connection } from "next/server";

import type { Paged } from "@/lib/pagination";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";
import { queryPage } from "@/server/db/paginate";

export type Person = { id: string; name: string };

export type SalesUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  jobTitle: string | null;
  managerName: string | null;
  customers: number;
  deals: number;
  isActive: boolean;
};

/** Admin: one page of sales users with their manager and how much they hold. */
export async function listSalesUsers(page: number): Promise<Paged<SalesUser>> {
  await requireRole("admin");
  await connection();
  const { rows, info } = await queryPage<{
    id: string;
    name: string;
    email: string;
    phone: string | null;
    job_title: string | null;
    manager_name: string | null;
    customers: string;
    deals: string;
    is_active: boolean;
  }>(
    `SELECT u.id, u.full_name AS name, u.email, s.phone, s.job_title, m.full_name AS manager_name,
            (SELECT count(*) FROM customer_owners o WHERE o.user_id = u.id) AS customers,
            (SELECT count(*) FROM quotations q WHERE q.created_by = u.id) AS deals,
            u.is_active
       FROM users u
       LEFT JOIN staff_profiles s ON s.user_id = u.id
       LEFT JOIN users m ON m.id = s.manager_id
      WHERE u.role = 'user'
      ORDER BY u.full_name, u.email`,
    [],
    page,
  );
  return {
    items: rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      jobTitle: row.job_title,
      managerName: row.manager_name,
      customers: Number(row.customers),
      deals: Number(row.deals),
      isActive: row.is_active,
    })),
    info,
  };
}

/** Admin: the managers a user can report to. */
export async function listManagers(): Promise<Person[]> {
  await requireRole("admin");
  await connection();
  const result = await query<Person>(
    "SELECT id, full_name AS name FROM users WHERE role = 'manager' AND is_active ORDER BY full_name",
  );
  return result.rows;
}

/** Admin: the sales users a customer can belong to. */
export async function listSalesOwners(): Promise<Person[]> {
  await requireRole("admin");
  await connection();
  const result = await query<Person>(
    "SELECT id, full_name AS name FROM users WHERE role = 'user' AND is_active ORDER BY full_name",
  );
  return result.rows;
}

/** Admin: who a customer belongs to, if anyone. */
export async function getCustomerOwnerId(customerId: string): Promise<string | null> {
  await requireRole("admin");
  await connection();
  const result = await query<{ user_id: string }>(
    "SELECT user_id FROM customer_owners WHERE customer_id::text = $1",
    [customerId],
  );
  return result.rows[0]?.user_id ?? null;
}
