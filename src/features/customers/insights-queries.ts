import "server-only";

import { connection } from "next/server";
import { z } from "zod";

import type { CustomerOrder, Deal, ProductValue } from "@/features/customers/insights";
import { ORDER_STATUSES } from "@/features/orders/constants";
import { PAYMENT_STATUSES } from "@/features/payments/constants";
import type { Paged } from "@/lib/pagination";
import { CUSTOMER_RESPONSES, QUOTATION_STATUSES } from "@/features/quotations/constants";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";
import { queryPage } from "@/server/db/paginate";

const dubaiDate = (column: string) => `to_char(${column} AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD')`;

type DealRow = {
  id: string;
  number: string;
  status: string;
  customer_response: string | null;
  total_fils: number;
  valid_until: string;
  created_date: string;
  submitted_date: string | null;
  decided_date: string | null;
  responded_date: string | null;
  order_status: string | null;
  products: string[];
};

type OrderRow = {
  id: string;
  number: string;
  quotation_number: string;
  status: string;
  total_fils: number;
  created_date: string;
  decided_date: string | null;
  payment_status: string | null;
  paid_date: string | null;
};

type CustomerRecord = {
  since: string | null;
  deals: Deal[];
  orders: CustomerOrder[];
  productValues: ProductValue[];
};

/**
 * User: the commercial record of one customer: only the signed-in user's own quotations and
 * the orders that came from them. Cost, margin and staff comments are never selected.
 */
export async function getCustomerRecord(customerId: string): Promise<CustomerRecord> {
  const user = await requireRole("user");
  await connection();
  if (!z.uuid().safeParse(customerId).success) {
    return { since: null, deals: [], orders: [], productValues: [] };
  }
  return loadRecord(user.id, customerId);
}

/** User: the same record across every customer (`null`) or for one, for reports. */
export async function getSalesReport(customerId: string | null): Promise<CustomerRecord> {
  const user = await requireRole("user");
  await connection();
  if (customerId !== null && !z.uuid().safeParse(customerId).success) {
    return { since: null, deals: [], orders: [], productValues: [] };
  }
  return loadRecord(user.id, customerId);
}

/**
 * User: receipts of verified payments on this customer's orders that came from the signed-in
 * user's own quotations, keyed by quotation id.
 */
export async function listMyReceipts(
  customerId: string,
): Promise<Map<string, { paymentId: string; number: string }>> {
  const user = await requireRole("user");
  await connection();
  if (!z.uuid().safeParse(customerId).success) return new Map();
  const result = await query<{ quotation_id: string; payment_id: string; receipt_number: string }>(
    `SELECT q.id AS quotation_id, p.id AS payment_id, p.receipt_number
       FROM payments p
       JOIN sales_orders so ON so.id = p.sales_order_id
       JOIN quotations q ON q.id = so.quotation_id
      WHERE q.created_by = $1 AND q.customer_id = $2
        AND p.status = 'verified' AND p.receipt_number IS NOT NULL`,
    [user.id, customerId],
  );
  return new Map(
    result.rows.map((row) => [
      row.quotation_id,
      { paymentId: row.payment_id, number: row.receipt_number },
    ]),
  );
}

/** User: one page of customers ranked by the value of their paid orders. */
export async function listTopCustomers(
  page: number,
): Promise<Paged<{ id: string; name: string; orders: number; paidFils: number }>> {
  const user = await requireRole("user");
  await connection();
  const { rows, info } = await queryPage<{
    id: string;
    name: string;
    orders: string;
    paid: string;
  }>(
    `SELECT c.id, c.name, count(*) AS orders, sum(so.total_fils) AS paid
       FROM sales_orders so
       JOIN customers c ON c.id = so.customer_id
       JOIN quotations q ON q.id = so.quotation_id
       JOIN customer_owners o ON o.customer_id = c.id AND o.user_id = $1
      WHERE so.status = 'paid' AND c.is_active AND q.created_by = $1
      GROUP BY c.id, c.name
      ORDER BY paid DESC, c.name, c.id`,
    [user.id],
    page,
  );
  return {
    items: rows.map((row) => ({
      id: row.id,
      name: row.name,
      orders: Number(row.orders),
      paidFils: Number(row.paid),
    })),
    info,
  };
}

async function loadRecord(userId: string, customerId: string | null): Promise<CustomerRecord> {
  const [customer, deals, orders, products] = await Promise.all([
    query<{ since: string }>(
      `SELECT ${dubaiDate("created_at")} AS since FROM customers WHERE id = $1`,
      [customerId],
    ),
    query<DealRow>(
      `SELECT q.id, q.number, q.status, q.customer_response, q.total_fils,
              to_char(q.valid_until, 'YYYY-MM-DD') AS valid_until,
              ${dubaiDate("q.created_at")} AS created_date,
              ${dubaiDate("q.submitted_at")} AS submitted_date,
              ${dubaiDate("q.decided_at")} AS decided_date,
              ${dubaiDate("q.customer_responded_at")} AS responded_date,
              so.status AS order_status,
              ARRAY(SELECT name FROM quotation_items
                     WHERE quotation_id = q.id ORDER BY position) AS products
         FROM quotations q
         LEFT JOIN sales_orders so ON so.quotation_id = q.id
        WHERE q.created_by = $1 AND ($2::uuid IS NULL OR q.customer_id = $2)
        ORDER BY q.created_at DESC`,
      [userId, customerId],
    ),
    query<OrderRow>(
      `SELECT so.id, so.number, q.number AS quotation_number, so.status, so.total_fils,
              ${dubaiDate("so.created_at")} AS created_date,
              ${dubaiDate("so.decided_at")} AS decided_date,
              p.status AS payment_status,
              ${dubaiDate("p.verified_at")} AS paid_date
         FROM sales_orders so
         JOIN quotations q ON q.id = so.quotation_id
         LEFT JOIN LATERAL (
           SELECT status, verified_at FROM payments
            WHERE sales_order_id = so.id ORDER BY submitted_at DESC LIMIT 1
         ) p ON true
        WHERE ($1::uuid IS NULL OR so.customer_id = $1) AND so.status <> 'draft'
          AND q.created_by = $2
        ORDER BY so.created_at DESC`,
      [customerId, userId],
    ),
    query<{ name: string; net_fils: string }>(
      `SELECT i.name, sum(i.line_total_fils) AS net_fils
         FROM sales_order_items i
         JOIN sales_orders so ON so.id = i.sales_order_id
         JOIN quotations q ON q.id = so.quotation_id
        WHERE ($1::uuid IS NULL OR so.customer_id = $1)
          AND so.status IN ('pending_approval', 'approved', 'paid') AND q.created_by = $2
        GROUP BY i.name`,
      [customerId, userId],
    ),
  ]);

  return {
    since: customer.rows[0]?.since ?? null,
    deals: deals.rows.map((row) => ({
      id: row.id,
      number: row.number,
      status: QUOTATION_STATUSES.find((value) => value === row.status) ?? "draft",
      response: CUSTOMER_RESPONSES.find((value) => value === row.customer_response) ?? null,
      totalFils: row.total_fils,
      validUntil: row.valid_until,
      createdDate: row.created_date,
      submittedDate: row.submitted_date,
      decidedDate: row.decided_date,
      respondedDate: row.responded_date,
      orderStatus: ORDER_STATUSES.find((value) => value === row.order_status) ?? null,
      products: row.products,
    })),
    orders: orders.rows.map((row) => ({
      id: row.id,
      number: row.number,
      quotationNumber: row.quotation_number,
      status: ORDER_STATUSES.find((value) => value === row.status) ?? "draft",
      totalFils: row.total_fils,
      createdDate: row.created_date,
      decidedDate: row.decided_date,
      paymentStatus: PAYMENT_STATUSES.find((value) => value === row.payment_status) ?? null,
      paidDate: row.payment_status === "verified" ? row.paid_date : null,
    })),
    productValues: products.rows.map((row) => ({ name: row.name, netFils: Number(row.net_fils) })),
  };
}
