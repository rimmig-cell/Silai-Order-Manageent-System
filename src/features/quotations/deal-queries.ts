import "server-only";

import { connection } from "next/server";

import { CUSTOMER_TYPES, type CustomerType } from "@/features/customers/constants";
import { isLeadSource, type LeadSource } from "@/features/leads/constants";
import type { DealTimes } from "@/features/quotations/path";
import { quotationIdSchema } from "@/features/quotations/schemas";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";

const dubaiTime = (column: string) =>
  `to_char(${column} AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD HH24:MI')`;

export type DealContext = {
  customerId: string;
  customerType: CustomerType;
  farmName: string | null;
  location: string | null;
  leadSource: LeadSource | null;
  times: DealTimes;
  receiptNumber: string | null;
  /** The current time, for deals that are still open. */
  now: string;
};

type Row = {
  customer_id: string;
  customer_type: string;
  farm_name: string | null;
  location: string | null;
  lead_source: string | null;
  lead_created_at: string | null;
  lead_qualified_at: string | null;
  created_at: string;
  approved_at: string | null;
  responded_at: string | null;
  paid_at: string | null;
  receipt_number: string | null;
  now: string;
};

/**
 * User: who one of the signed-in user's own quotations is for and when each step happened.
 * A lead is only linked to the customer's first quotation. Cost and margin are never selected.
 */
export async function getMyDealContext(id: string): Promise<DealContext | null> {
  const user = await requireRole("user");
  await connection();
  if (!quotationIdSchema.safeParse(id).success) return null;

  const result = await query<Row>(
    `SELECT c.id AS customer_id, c.customer_type, c.farm_name, c.location,
            l.source AS lead_source,
            ${dubaiTime("l.created_at")} AS lead_created_at,
            ${dubaiTime("l.qualified_at")} AS lead_qualified_at,
            ${dubaiTime("q.created_at")} AS created_at,
            CASE WHEN q.status = 'approved' THEN ${dubaiTime("q.decided_at")} END AS approved_at,
            ${dubaiTime("q.customer_responded_at")} AS responded_at,
            ${dubaiTime("p.verified_at")} AS paid_at,
            p.receipt_number,
            ${dubaiTime("now()")} AS now
       FROM quotations q
       JOIN customers c ON c.id = q.customer_id
       LEFT JOIN LATERAL (
         SELECT source, created_at,
                (SELECT max(created_at) FROM lead_events
                  WHERE lead_id = leads.id AND to_status = 'qualified') AS qualified_at
           FROM leads
          WHERE customer_id = q.customer_id AND created_by = $2
            AND NOT EXISTS (SELECT 1 FROM quotations earlier
                             WHERE earlier.customer_id = q.customer_id
                               AND earlier.created_at < q.created_at)
       ) l ON true
       LEFT JOIN sales_orders so ON so.quotation_id = q.id
       LEFT JOIN LATERAL (
         SELECT verified_at, receipt_number FROM payments
          WHERE sales_order_id = so.id AND status = 'verified' LIMIT 1
       ) p ON true
      WHERE q.id = $1 AND q.created_by = $2`,
    [id, user.id],
  );
  const row = result.rows[0];
  if (!row) return null;

  return {
    customerId: row.customer_id,
    customerType: CUSTOMER_TYPES.find((type) => type === row.customer_type) ?? CUSTOMER_TYPES[0],
    farmName: row.farm_name,
    location: row.location,
    leadSource: row.lead_source && isLeadSource(row.lead_source) ? row.lead_source : null,
    times: {
      leadCreatedAt: row.lead_created_at,
      leadQualifiedAt: row.lead_qualified_at,
      createdAt: row.created_at,
      approvedAt: row.approved_at,
      respondedAt: row.responded_at,
      paidAt: row.paid_at,
    },
    receiptNumber: row.receipt_number,
    now: row.now,
  };
}
