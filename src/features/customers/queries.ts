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

/** User: one page of active customers. */
export async function listActiveCustomersPage(page: number): Promise<Paged<Customer>> {
  await requireRole("admin", "user");
  await connection();
  const { rows, info } = await queryPage<CustomerRow>(
    `SELECT ${COLUMNS} FROM customers WHERE is_active ORDER BY name, code`,
    [],
    page,
  );
  return { items: rows.map(toCustomer), info };
}

/** Admin and User (read-only): every active customer, for pickers. */
export async function listActiveCustomers(): Promise<Customer[]> {
  await requireRole("admin", "user");
  await connection();
  const result = await query<CustomerRow>(
    `SELECT ${COLUMNS} FROM customers WHERE is_active ORDER BY name`,
  );
  return result.rows.map(toCustomer);
}

/** User (read-only): one active customer, or null if the id is invalid / not found / inactive. */
export async function getActiveCustomerForUser(id: string): Promise<Customer | null> {
  await requireRole("user");
  await connection();
  if (!idSchema.safeParse(id).success) return null;
  const result = await query<CustomerRow>(
    `SELECT ${COLUMNS} FROM customers WHERE id = $1 AND is_active`,
    [id],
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
