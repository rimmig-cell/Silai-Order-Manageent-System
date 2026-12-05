import "server-only";

import { connection } from "next/server";

import { CUSTOMER_TYPES, type CustomerType } from "@/features/customers/constants";
import { isLeadSource, type LeadSource } from "@/features/leads/constants";
import { ORDER_STATUSES } from "@/features/orders/constants";
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from "@/features/payments/constants";
import { CUSTOMER_RESPONSES, QUOTATION_STATUSES } from "@/features/quotations/constants";
import type { DealFacts } from "@/features/quotations/history";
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
  return loadContext(id, user.id);
}

/** Admin: the same for any quotation. */
export async function getDealContextForAdmin(id: string): Promise<DealContext | null> {
  await requireRole("admin");
  await connection();
  return loadContext(id, null);
}

/** `ownerId` limits the lookup to one sales user's quotation; null is for the Admin. */
async function loadContext(id: string, ownerId: string | null): Promise<DealContext | null> {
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
          WHERE customer_id = q.customer_id AND created_by = q.created_by
            AND NOT EXISTS (SELECT 1 FROM quotations earlier
                             WHERE earlier.customer_id = q.customer_id
                               AND earlier.created_at < q.created_at)
       ) l ON true
       LEFT JOIN sales_orders so ON so.quotation_id = q.id
       LEFT JOIN LATERAL (
         SELECT verified_at, receipt_number FROM payments
          WHERE sales_order_id = so.id AND status = 'verified' LIMIT 1
       ) p ON true
      WHERE q.id = $1 AND ($2::uuid IS NULL OR q.created_by = $2)`,
    [id, ownerId],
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

type LeadTimes = Pick<DealTimes, "leadCreatedAt" | "leadQualifiedAt">;

type FactsRow = {
  status: string;
  validity_passed: boolean;
  created_at: string;
  created_by: string;
  submitted_at: string | null;
  decided_at: string | null;
  decided_by: string | null;
  response: string | null;
  responded_at: string | null;
  responded_by: string | null;
  order_number: string | null;
  order_status: string | null;
  order_created_at: string | null;
  order_decided_at: string | null;
  order_decided_by: string | null;
  payment_status: string | null;
  payment_method: string | null;
  payment_submitted_at: string | null;
  payment_verified_at: string | null;
  payment_verified_by: string | null;
  receipt_number: string | null;
};

/**
 * User: who did each step of one of their own deals, and when. Comments, cost and margin are
 * never selected.
 */
export async function getMyDealFacts(id: string, lead: LeadTimes): Promise<DealFacts | null> {
  const user = await requireRole("user");
  await connection();
  return loadFacts(id, lead, user.id);
}

/** Admin: the same for any quotation. */
export async function getDealFactsForAdmin(id: string, lead: LeadTimes): Promise<DealFacts | null> {
  await requireRole("admin");
  await connection();
  return loadFacts(id, lead, null);
}

async function loadFacts(
  id: string,
  lead: LeadTimes,
  ownerId: string | null,
): Promise<DealFacts | null> {
  if (!quotationIdSchema.safeParse(id).success) return null;

  const result = await query<FactsRow>(
    `SELECT q.status,
            q.valid_until < (now() AT TIME ZONE 'Asia/Dubai')::date AS validity_passed,
            ${dubaiTime("q.created_at")} AS created_at, maker.full_name AS created_by,
            ${dubaiTime("q.submitted_at")} AS submitted_at,
            ${dubaiTime("q.decided_at")} AS decided_at, decider.full_name AS decided_by,
            q.customer_response AS response,
            ${dubaiTime("q.customer_responded_at")} AS responded_at,
            q.customer_responded_name AS responded_by,
            so.number AS order_number, so.status AS order_status,
            ${dubaiTime("so.created_at")} AS order_created_at,
            ${dubaiTime("so.decided_at")} AS order_decided_at,
            approver.full_name AS order_decided_by,
            p.status AS payment_status, p.method AS payment_method,
            ${dubaiTime("p.submitted_at")} AS payment_submitted_at,
            ${dubaiTime("p.verified_at")} AS payment_verified_at,
            verifier.full_name AS payment_verified_by, p.receipt_number
       FROM quotations q
       JOIN users maker ON maker.id = q.created_by
       LEFT JOIN users decider ON decider.id = q.decided_by
       LEFT JOIN sales_orders so ON so.quotation_id = q.id
       LEFT JOIN users approver ON approver.id = so.decided_by
       LEFT JOIN LATERAL (
         SELECT status, method, submitted_at, verified_at, verified_by, receipt_number
           FROM payments WHERE sales_order_id = so.id ORDER BY submitted_at DESC LIMIT 1
       ) p ON true
       LEFT JOIN users verifier ON verifier.id = p.verified_by
      WHERE q.id = $1 AND ($2::uuid IS NULL OR q.created_by = $2)`,
    [id, ownerId],
  );
  const row = result.rows[0];
  if (!row) return null;

  const orderStatus = ORDER_STATUSES.find((value) => value === row.order_status);
  const paymentStatus = PAYMENT_STATUSES.find((value) => value === row.payment_status);
  const method = PAYMENT_METHODS.find((value) => value === row.payment_method);

  return {
    leadCreatedAt: lead.leadCreatedAt,
    leadQualifiedAt: lead.leadQualifiedAt,
    status: QUOTATION_STATUSES.find((value) => value === row.status) ?? "draft",
    validityPassed: row.validity_passed,
    createdAt: row.created_at,
    createdBy: row.created_by,
    submittedAt: row.submitted_at,
    decidedAt: row.decided_at,
    decidedBy: row.decided_by,
    response: CUSTOMER_RESPONSES.find((value) => value === row.response) ?? null,
    respondedAt: row.responded_at,
    respondedBy: row.responded_by,
    order:
      row.order_number && orderStatus && row.order_created_at
        ? {
            number: row.order_number,
            status: orderStatus,
            createdAt: row.order_created_at,
            decidedAt: row.order_decided_at,
            decidedBy: row.order_decided_by,
          }
        : null,
    payment:
      paymentStatus && method && row.payment_submitted_at
        ? {
            status: paymentStatus,
            method: PAYMENT_METHOD_LABELS[method],
            submittedAt: row.payment_submitted_at,
            verifiedAt: row.payment_verified_at,
            verifiedBy: row.payment_verified_by,
            receiptNumber: row.receipt_number,
          }
        : null,
  };
}
