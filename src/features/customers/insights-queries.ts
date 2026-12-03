import "server-only";

import { connection } from "next/server";
import { z } from "zod";

import type { CustomerOrder, Deal, ProductValue } from "@/features/customers/insights";
import { ORDER_STATUSES } from "@/features/orders/constants";
import { PAYMENT_STATUSES } from "@/features/payments/constants";
import { CUSTOMER_RESPONSES, QUOTATION_STATUSES } from "@/features/quotations/constants";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";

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

/**
 * User: the commercial record of one customer. Quotations are only the signed-in user's own;
 * orders are all of the customer's. Cost, margin and staff comments are never selected.
 */
export async function getCustomerRecord(customerId: string): Promise<{
  since: string | null;
  deals: Deal[];
  orders: CustomerOrder[];
  productValues: ProductValue[];
}> {
  const user = await requireRole("user");
  await connection();
  if (!z.uuid().safeParse(customerId).success) {
    return { since: null, deals: [], orders: [], productValues: [] };
  }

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
        WHERE q.created_by = $1 AND q.customer_id = $2
        ORDER BY q.created_at DESC`,
      [user.id, customerId],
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
        WHERE so.customer_id = $1 AND so.status <> 'draft'
        ORDER BY so.created_at DESC`,
      [customerId],
    ),
    query<{ name: string; net_fils: string }>(
      `SELECT i.name, sum(i.line_total_fils) AS net_fils
         FROM sales_order_items i
         JOIN sales_orders so ON so.id = i.sales_order_id
        WHERE so.customer_id = $1 AND so.status IN ('pending_approval', 'approved', 'paid')
        GROUP BY i.name`,
      [customerId],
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
