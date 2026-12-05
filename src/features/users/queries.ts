import "server-only";

import { connection } from "next/server";

import { userIdSchema, type StaffRole } from "@/features/users/schemas";
import type { Paged } from "@/lib/pagination";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";
import { queryPage } from "@/server/db/paginate";

export type Person = { id: string; name: string };

export type StaffUser = {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  phone: string | null;
  jobTitle: string | null;
  managerId: string | null;
  managerName: string | null;
  customers: number;
  deals: number;
  isActive: boolean;
};

type StaffRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string | null;
  job_title: string | null;
  manager_id: string | null;
  manager_name: string | null;
  customers: string;
  deals: string;
  is_active: boolean;
};

// Password hashes are never selected.
const STAFF_SELECT = `
  SELECT u.id, u.full_name AS name, u.email, u.role, s.phone, s.job_title, s.manager_id,
         m.full_name AS manager_name,
         (SELECT count(*) FROM customer_owners o WHERE o.user_id = u.id) AS customers,
         (SELECT count(*) FROM quotations q WHERE q.created_by = u.id) AS deals,
         u.is_active
    FROM users u
    LEFT JOIN staff_profiles s ON s.user_id = u.id
    LEFT JOIN users m ON m.id = s.manager_id
   WHERE u.role IN ('user', 'manager')`;

function toStaffUser(row: StaffRow): StaffUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role === "manager" ? "manager" : "user",
    phone: row.phone,
    jobTitle: row.job_title,
    managerId: row.manager_id,
    managerName: row.manager_name,
    customers: Number(row.customers),
    deals: Number(row.deals),
    isActive: row.is_active,
  };
}

/** Admin: one page of managers and sales users, managers first. */
export async function listStaffUsers(page: number): Promise<Paged<StaffUser>> {
  await requireRole("admin");
  await connection();
  const { rows, info } = await queryPage<StaffRow>(
    `${STAFF_SELECT} ORDER BY (u.role = 'manager') DESC, u.full_name, u.email`,
    [],
    page,
  );
  return { items: rows.map(toStaffUser), info };
}

/** Admin: one manager or sales user, or null. */
export async function getStaffUser(id: string): Promise<StaffUser | null> {
  await requireRole("admin");
  await connection();
  if (!userIdSchema.safeParse(id).success) return null;
  const result = await query<StaffRow>(`${STAFF_SELECT} AND u.id = $1`, [id]);
  const row = result.rows[0];
  return row ? toStaffUser(row) : null;
}

/** Admin: who people can report to — active managers, and active Admins. */
export async function listSupervisors(): Promise<{ managers: Person[]; admins: Person[] }> {
  await requireRole("admin");
  await connection();
  const result = await query<Person & { role: string }>(
    `SELECT id, full_name AS name, role FROM users
      WHERE role IN ('manager', 'admin') AND is_active ORDER BY full_name`,
  );
  const of = (role: string) =>
    result.rows.filter((row) => row.role === role).map(({ id, name }) => ({ id, name }));
  return { managers: of("manager"), admins: of("admin") };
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
