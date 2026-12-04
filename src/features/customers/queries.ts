import type { Paged } from "@/lib/pagination";
import { queryPage } from "@/server/db/paginate";
import "server-only";

import { connection } from "next/server";

import { CUSTOMER_TYPES, type CustomerType } from "@/features/customers/constants";
import { idSchema } from "@/features/customers/schemas";
import type { Customer } from "@/features/customers/types";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";

type CustomerRow = {
  id: string;
  code: string;
  customer_type: string;
  name: string;
  contact_person: string | null;
  phone: string;
  email: string | null;
  farm_name: string | null;
  emirate: string;
  location: string | null;
  farm_size_ha: string | null;
  crops: string | null;
  is_active: boolean;
};

const COLUMNS = `id, code, customer_type, name, contact_person, phone, email, farm_name,
  emirate, location, farm_size_ha, crops, is_active`;

/** Limits a customer query to the sales user whose id is the first parameter. */
const OWNED = `EXISTS (SELECT 1 FROM customer_owners o WHERE o.customer_id = customers.id AND o.user_id = $1)`;

function isCustomerType(value: string): value is CustomerType {
  return (CUSTOMER_TYPES as readonly string[]).includes(value);
}

function toCustomer(row: CustomerRow): Customer {
  return {
    id: row.id,
    code: row.code,
    customerType: isCustomerType(row.customer_type) ? row.customer_type : "cash",
    name: row.name,
    contactPerson: row.contact_person,
    phone: row.phone,
    email: row.email,
    farmName: row.farm_name,
    emirate: row.emirate,
    location: row.location,
    farmSizeHa: row.farm_size_ha,
    crops: row.crops,
    isActive: row.is_active,
  };
}

/** Admin: one page of all customers, including inactive ones. */
export async function listCustomers(page: number): Promise<Paged<Customer>> {
  await requireRole("admin");
  await connection();
  const { rows, info } = await queryPage<CustomerRow>(
    `SELECT ${COLUMNS} FROM customers ORDER BY name, code`,
    [],
    page,
  );
  return { items: rows.map(toCustomer), info };
}

/** User: one page of the active customers that belong to the signed-in sales user. */
export async function listActiveCustomersPage(page: number): Promise<Paged<Customer>> {
  const user = await requireRole("user");
  await connection();
  const { rows, info } = await queryPage<CustomerRow>(
    `SELECT ${COLUMNS} FROM customers WHERE is_active AND ${OWNED} ORDER BY name, code`,
    [user.id],
    page,
  );
  return { items: rows.map(toCustomer), info };
}

/** User: every active customer of the signed-in sales user, for pickers. */
export async function listActiveCustomers(): Promise<Customer[]> {
  const user = await requireRole("user");
  await connection();
  const result = await query<CustomerRow>(
    `SELECT ${COLUMNS} FROM customers WHERE is_active AND ${OWNED} ORDER BY name`,
    [user.id],
  );
  return result.rows.map(toCustomer);
}

/** User: one of their own active customers, or null (unknown, inactive or someone else's). */
export async function getActiveCustomerForUser(id: string): Promise<Customer | null> {
  const user = await requireRole("user");
  await connection();
  if (!idSchema.safeParse(id).success) return null;
  const result = await query<CustomerRow>(
    `SELECT ${COLUMNS} FROM customers WHERE id = $2 AND is_active AND ${OWNED}`,
    [user.id, id],
  );
  const row = result.rows[0];
  return row ? toCustomer(row) : null;
}

/** Admin: one customer for the edit form, or null if the id is invalid / not found. */
export async function getCustomer(id: string): Promise<Customer | null> {
  await requireRole("admin");
  await connection();
  if (!idSchema.safeParse(id).success) return null;
  const result = await query<CustomerRow>(`SELECT ${COLUMNS} FROM customers WHERE id = $1`, [id]);
  const row = result.rows[0];
  return row ? toCustomer(row) : null;
}
