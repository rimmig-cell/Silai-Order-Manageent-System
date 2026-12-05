import "server-only";

import { connection } from "next/server";

import { CUSTOMER_TYPES, type CustomerType } from "@/features/customers/constants";
import { ORDER_STATUSES } from "@/features/orders/constants";
import { dealStage, type DealStage } from "@/features/customers/insights";
import { CUSTOMER_RESPONSES, QUOTATION_STATUSES } from "@/features/quotations/constants";
import { quotationIdSchema } from "@/features/quotations/schemas";
import { todayInDubai } from "@/lib/date";
import type { Paged } from "@/lib/pagination";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";
import { queryPage } from "@/server/db/paginate";

const dubaiDate = (column: string) => `to_char(${column} AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD')`;

export type AdminDeal = {
  id: string;
  number: string;
  customerName: string;
  createdByName: string;
  managerName: string | null;
  totalFils: number;
  createdDate: string;
  validUntil: string;
  stage: DealStage;
};

/** Admin: one page of every deal from every sales user, drafts included, newest first. */
export async function listDealsForAdmin(page: number): Promise<Paged<AdminDeal>> {
  await requireRole("admin");
  await connection();
  const { rows, info } = await queryPage<{
    id: string;
    number: string;
    customer_name: string;
    created_by_name: string;
    manager_name: string | null;
    total_fils: number;
    created_date: string;
    valid_until: string;
    status: string;
    customer_response: string | null;
    decided_date: string | null;
    responded_date: string | null;
    order_status: string | null;
  }>(
    `SELECT q.id, q.number, c.name AS customer_name, u.full_name AS created_by_name,
            m.full_name AS manager_name, q.total_fils,
            ${dubaiDate("q.created_at")} AS created_date,
            to_char(q.valid_until, 'YYYY-MM-DD') AS valid_until,
            q.status, q.customer_response,
            ${dubaiDate("q.decided_at")} AS decided_date,
            ${dubaiDate("q.customer_responded_at")} AS responded_date,
            so.status AS order_status
       FROM quotations q
       JOIN customers c ON c.id = q.customer_id
       JOIN users u ON u.id = q.created_by
       LEFT JOIN staff_profiles s ON s.user_id = u.id
       LEFT JOIN users m ON m.id = s.manager_id
       LEFT JOIN sales_orders so ON so.quotation_id = q.id
      ORDER BY q.created_at DESC, q.number DESC`,
    [],
    page,
  );
  const today = todayInDubai();

  return {
    info,
    items: rows.map((row) => ({
      id: row.id,
      number: row.number,
      customerName: row.customer_name,
      createdByName: row.created_by_name,
      managerName: row.manager_name,
      totalFils: row.total_fils,
      createdDate: row.created_date,
      validUntil: row.valid_until,
      stage: dealStage(
        {
          id: row.id,
          number: row.number,
          status: QUOTATION_STATUSES.find((value) => value === row.status) ?? "draft",
          response: CUSTOMER_RESPONSES.find((value) => value === row.customer_response) ?? null,
          totalFils: row.total_fils,
          validUntil: row.valid_until,
          createdDate: row.created_date,
          submittedDate: null,
          decidedDate: row.decided_date,
          respondedDate: row.responded_date,
          orderStatus: ORDER_STATUSES.find((value) => value === row.order_status) ?? null,
          products: [],
        },
        today,
      ),
    })),
  };
}

export type PersonDetails = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  jobTitle: string | null;
  isActive: boolean;
};

export type DealParties = {
  creator: PersonDetails;
  /** Who the creator reports to. */
  manager: PersonDetails | null;
  customer: {
    id: string;
    code: string;
    name: string;
    type: CustomerType;
    contactPerson: string | null;
    phone: string;
    email: string | null;
    farmName: string | null;
    emirate: string;
    location: string | null;
    farmSizeHa: string | null;
    crops: string | null;
    isActive: boolean;
    salesUserName: string | null;
  };
  /** The verified payment, for its receipt. */
  receiptPaymentId: string | null;
};

const person = (alias: string, profile: string) =>
  `CASE WHEN ${alias}.id IS NULL THEN NULL ELSE json_build_object(
     'id', ${alias}.id, 'name', ${alias}.full_name, 'email', ${alias}.email,
     'phone', ${profile}.phone, 'jobTitle', ${profile}.job_title,
     'isActive', ${alias}.is_active) END`;

/** Admin: the people and the customer behind one deal. Password hashes are never selected. */
export async function getDealParties(id: string): Promise<DealParties | null> {
  await requireRole("admin");
  await connection();
  if (!quotationIdSchema.safeParse(id).success) return null;

  const result = await query<{
    creator: PersonDetails;
    manager: PersonDetails | null;
    customer_id: string;
    code: string;
    name: string;
    customer_type: string;
    contact_person: string | null;
    phone: string;
    email: string | null;
    farm_name: string | null;
    emirate: string;
    location: string | null;
    farm_size_ha: string | null;
    crops: string | null;
    is_active: boolean;
    sales_user_name: string | null;
    receipt_payment_id: string | null;
  }>(
    `SELECT ${person("u", "up")} AS creator, ${person("m", "mp")} AS manager,
            c.id AS customer_id, c.code, c.name, c.customer_type, c.contact_person, c.phone,
            c.email, c.farm_name, c.emirate, c.location, c.farm_size_ha, c.crops, c.is_active,
            owner.full_name AS sales_user_name,
            (SELECT p.id FROM payments p JOIN sales_orders so ON so.id = p.sales_order_id
              WHERE so.quotation_id = q.id AND p.status = 'verified' LIMIT 1) AS receipt_payment_id
       FROM quotations q
       JOIN users u ON u.id = q.created_by
       LEFT JOIN staff_profiles up ON up.user_id = u.id
       LEFT JOIN users m ON m.id = up.manager_id
       LEFT JOIN staff_profiles mp ON mp.user_id = m.id
       JOIN customers c ON c.id = q.customer_id
       LEFT JOIN customer_owners o ON o.customer_id = c.id
       LEFT JOIN users owner ON owner.id = o.user_id
      WHERE q.id = $1`,
    [id],
  );
  const row = result.rows[0];
  if (!row) return null;

  return {
    creator: row.creator,
    manager: row.manager,
    customer: {
      id: row.customer_id,
      code: row.code,
      name: row.name,
      type: CUSTOMER_TYPES.find((type) => type === row.customer_type) ?? CUSTOMER_TYPES[0],
      contactPerson: row.contact_person,
      phone: row.phone,
      email: row.email,
      farmName: row.farm_name,
      emirate: row.emirate,
      location: row.location,
      farmSizeHa: row.farm_size_ha,
      crops: row.crops,
      isActive: row.is_active,
      salesUserName: row.sales_user_name,
    },
    receiptPaymentId: row.receipt_payment_id,
  };
}
