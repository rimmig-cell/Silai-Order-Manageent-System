import { inTeam } from "@/server/auth/team";
import type { Paged } from "@/lib/pagination";
import { queryPage } from "@/server/db/paginate";
import "server-only";

import { connection } from "next/server";

import {
  CUSTOMER_RESPONSES,
  QUOTATION_STATUSES,
  type CustomerResponse,
  type QuotationStatus,
} from "@/features/quotations/constants";
import { loadMessages } from "@/features/messages/load";
import type { ChatMessage } from "@/features/messages/types";
import { quotationIdSchema } from "@/features/quotations/schemas";
import { buildQuotationProgress, type QuotationProgress } from "@/features/quotations/stages";
import { ORDER_STATUSES } from "@/features/orders/constants";
import { PAYMENT_STATUSES } from "@/features/payments/constants";
import type {
  QuotationDetail,
  QuotationItem,
  QuotationListItem,
} from "@/features/quotations/types";
import type { ChatOrder, ChatQuotation } from "@/features/quotations/chat-script";
import { todayInDubai } from "@/lib/date";
import type { DeliveryCode } from "@/lib/pricing";
import { requireRole, type SessionUser } from "@/server/auth/session";
import { query } from "@/server/db/client";

type ListRow = {
  id: string;
  number: string;
  customer_name: string;
  created_by_name: string;
  status: string;
  total_fils: number;
  issue_date: string;
  valid_until: string;
  is_expired: boolean;
  customer_response: string | null;
};

type DetailRow = ListRow & {
  customer_code: string;
  customer_phone: string;
  customer_emirate: string;
  delivery_method: string;
  delivery_method_name: string;
  notes: string | null;
  subtotal_fils: number;
  delivery_charge_fils: number;
  vat_fils: number;
  decided_by_name: string | null;
  decided_date: string | null;
  decision_comment: string | null;
  sales_order_id: string | null;
  sales_order_number: string | null;
  sales_order_status: string | null;
  customer_responded_name: string | null;
  customer_responded_at: string | null;
  customer_comment: string | null;
  sales_order_eligible: boolean;
};

type ItemRow = {
  id: string;
  sku: string;
  name: string;
  unit: string;
  quantity: number;
  unit_price_fils: number;
  line_total_fils: number;
};

function isStatus(value: string): value is QuotationStatus {
  return (QUOTATION_STATUSES as readonly string[]).includes(value);
}

function isCustomerResponse(value: string | null): value is CustomerResponse {
  return value !== null && (CUSTOMER_RESPONSES as readonly string[]).includes(value);
}

function isDeliveryCode(value: string): value is DeliveryCode {
  return value === "delivery" || value === "collection";
}

// Dates are returned as text (YYYY-MM-DD) so no timezone conversion can shift them.
const LIST_SELECT = `
  q.id, q.number, c.name AS customer_name, u.full_name AS created_by_name,
  q.status, q.total_fils,
  to_char(q.issue_date, 'YYYY-MM-DD') AS issue_date,
  to_char(q.valid_until, 'YYYY-MM-DD') AS valid_until,
  (q.status IN ('draft', 'submitted')
     AND q.valid_until < (now() AT TIME ZONE 'Asia/Dubai')::date) AS is_expired,
  q.customer_response`;

const LIST_FROM = `
  FROM quotations q
  JOIN customers c ON c.id = q.customer_id
  JOIN users u ON u.id = q.created_by`;

const DETAIL_SELECT = `${LIST_SELECT},
  c.code AS customer_code, c.phone AS customer_phone, c.emirate AS customer_emirate,
  q.delivery_method, d.name AS delivery_method_name, q.notes,
  q.subtotal_fils, q.delivery_charge_fils, q.vat_fils,
  dm.full_name AS decided_by_name,
  to_char(q.decided_at AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD') AS decided_date,
  q.decision_comment,
  q.customer_responded_name,
  to_char(q.customer_responded_at AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD HH24:MI') AS customer_responded_at,
  q.customer_comment, q.sales_order_eligible,
  so.id AS sales_order_id, so.number AS sales_order_number, so.status AS sales_order_status`;

const DETAIL_FROM = `${LIST_FROM}
  JOIN delivery_methods d ON d.code = q.delivery_method
  LEFT JOIN users dm ON dm.id = q.decided_by
  LEFT JOIN sales_orders so ON so.quotation_id = q.id`;

function toListItem(row: ListRow): QuotationListItem {
  return {
    id: row.id,
    number: row.number,
    customerName: row.customer_name,
    createdByName: row.created_by_name,
    status: isStatus(row.status) ? row.status : "draft",
    totalFils: row.total_fils,
    issueDate: row.issue_date,
    validUntil: row.valid_until,
    isExpired: row.is_expired,
    customerResponse: isCustomerResponse(row.customer_response) ? row.customer_response : null,
  };
}

/** Loads one quotation (with items). `condition` MUST be a fixed SQL fragment; values go in params. */
async function loadDetail(
  id: string,
  condition: string,
  params: unknown[],
): Promise<QuotationDetail | null> {
  if (!quotationIdSchema.safeParse(id).success) return null;

  const result = await query<DetailRow>(
    `SELECT ${DETAIL_SELECT} ${DETAIL_FROM} WHERE q.id = $1 AND ${condition}`,
    [id, ...params],
  );
  const row = result.rows[0];
  if (!row) return null;

  const items = await query<ItemRow>(
    `SELECT id, sku, name, unit, quantity, unit_price_fils, line_total_fils
       FROM quotation_items WHERE quotation_id = $1 ORDER BY position`,
    [id],
  );

  return {
    ...toListItem(row),
    customerCode: row.customer_code,
    customerPhone: row.customer_phone,
    customerEmirate: row.customer_emirate,
    deliveryMethod: isDeliveryCode(row.delivery_method) ? row.delivery_method : "collection",
    deliveryMethodName: row.delivery_method_name,
    notes: row.notes,
    subtotalFils: row.subtotal_fils,
    deliveryChargeFils: row.delivery_charge_fils,
    vatFils: row.vat_fils,
    decidedByName: row.decided_by_name,
    decidedDate: row.decided_date,
    decisionComment: row.decision_comment,
    salesOrder:
      row.sales_order_id && row.sales_order_number && row.sales_order_status
        ? {
            id: row.sales_order_id,
            number: row.sales_order_number,
            status: row.sales_order_status,
          }
        : null,
    customerRespondedName: row.customer_responded_name,
    customerRespondedAt: row.customer_responded_at,
    customerComment: row.customer_comment,
    salesOrderEligible: row.sales_order_eligible,
    items: items.rows.map((item): QuotationItem => ({
      id: item.id,
      sku: item.sku,
      name: item.name,
      unit: item.unit,
      quantity: item.quantity,
      unitPriceFils: item.unit_price_fils,
      lineTotalFils: item.line_total_fils,
    })),
  };
}

/** User: one page of the signed-in user's own quotations, newest first. */
export async function listMyQuotations(page: number): Promise<Paged<QuotationListItem>> {
  const user = await requireRole("user");
  await connection();
  const { rows, info } = await queryPage<ListRow>(
    `SELECT ${LIST_SELECT} ${LIST_FROM} WHERE q.created_by = $1
      ORDER BY q.created_at DESC, q.number DESC`,
    [user.id],
    page,
  );
  return { items: rows.map(toListItem), info };
}

/** User: one of the signed-in user's own quotations (null if missing or owned by someone else). */
export async function getMyQuotation(id: string): Promise<QuotationDetail | null> {
  const user = await requireRole("user");
  await connection();
  return loadDetail(id, "q.created_by = $2", [user.id]);
}

type ProgressRow = {
  status: string;
  customer_response: string | null;
  validity_passed: boolean;
  issue_date: string;
  submitted_date: string | null;
  decided_date: string | null;
  responded_date: string | null;
  order_status: string | null;
  order_created_date: string | null;
  order_decided_date: string | null;
  payment_status: string | null;
  payment_submitted_date: string | null;
  payment_verified_date: string | null;
};

const dubaiDate = (column: string) => `to_char(${column} AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD')`;

/** User: where one of the signed-in user's own quotations is on its journey. */
export async function getMyQuotationProgress(id: string): Promise<QuotationProgress | null> {
  const user = await requireRole("user");
  await connection();
  return loadProgress(id, user.id);
}

/** Admin: any quotation in full, drafts included. */
export async function getDealForAdmin(id: string): Promise<QuotationDetail | null> {
  await requireRole("admin");
  await connection();
  return loadDetail(id, "true", []);
}

/** Admin: where any quotation is on its journey. */
export async function getDealProgressForAdmin(id: string): Promise<QuotationProgress | null> {
  await requireRole("admin");
  await connection();
  return loadProgress(id, null);
}

/** `ownerId` limits the lookup to one sales user's quotation; null is for the Admin. */
async function loadProgress(id: string, ownerId: string | null): Promise<QuotationProgress | null> {
  if (!quotationIdSchema.safeParse(id).success) return null;

  const result = await query<ProgressRow>(
    `SELECT q.status, q.customer_response,
            q.valid_until < (now() AT TIME ZONE 'Asia/Dubai')::date AS validity_passed,
            to_char(q.issue_date, 'YYYY-MM-DD') AS issue_date,
            ${dubaiDate("q.submitted_at")} AS submitted_date,
            ${dubaiDate("q.decided_at")} AS decided_date,
            ${dubaiDate("q.customer_responded_at")} AS responded_date,
            so.status AS order_status,
            ${dubaiDate("so.created_at")} AS order_created_date,
            ${dubaiDate("so.decided_at")} AS order_decided_date,
            p.status AS payment_status,
            ${dubaiDate("p.submitted_at")} AS payment_submitted_date,
            ${dubaiDate("p.verified_at")} AS payment_verified_date
       FROM quotations q
       LEFT JOIN sales_orders so ON so.quotation_id = q.id
       LEFT JOIN LATERAL (
         SELECT status, submitted_at, verified_at FROM payments
          WHERE sales_order_id = so.id ORDER BY submitted_at DESC LIMIT 1
       ) p ON true
      WHERE q.id = $1 AND ($2::uuid IS NULL OR q.created_by = $2)`,
    [id, ownerId],
  );
  const row = result.rows[0];
  if (!row) return null;

  const orderStatus = ORDER_STATUSES.find((status) => status === row.order_status);
  const paymentStatus = PAYMENT_STATUSES.find((status) => status === row.payment_status);

  return buildQuotationProgress({
    status: isStatus(row.status) ? row.status : "draft",
    customerResponse: isCustomerResponse(row.customer_response) ? row.customer_response : null,
    validityPassed: row.validity_passed,
    issueDate: row.issue_date,
    submittedDate: row.submitted_date,
    decidedDate: row.decided_date,
    respondedDate: row.responded_date,
    order:
      orderStatus && row.order_created_date
        ? {
            status: orderStatus,
            createdDate: row.order_created_date,
            decidedDate: row.order_decided_date,
          }
        : null,
    payment:
      paymentStatus && row.payment_submitted_date
        ? {
            status: paymentStatus,
            submittedDate: row.payment_submitted_date,
            verifiedDate: row.payment_verified_date,
          }
        : null,
  });
}

/** Manager: one page of their team's quotations awaiting review or decided (never drafts). */
export async function listQuotationsForReview(
  group: "pending" | "decided",
  page: number,
): Promise<Paged<QuotationListItem>> {
  const manager = await requireRole("manager");
  await connection();
  const { rows, info } = await queryPage<ListRow>(
    `SELECT ${LIST_SELECT} ${LIST_FROM}
      WHERE q.status <> 'draft' AND (q.status = 'submitted') = $1
        AND ${inTeam("q.created_by", 2)}
      ORDER BY CASE WHEN q.status = 'submitted' THEN q.submitted_at END DESC,
               q.decided_at DESC NULLS LAST,
               q.number DESC`,
    [group === "pending", manager.id],
    page,
  );
  return { items: rows.map(toListItem), info };
}

/** Manager: one submitted/decided quotation of their team (null otherwise). */
export async function getQuotationForReview(id: string): Promise<QuotationDetail | null> {
  const manager = await requireRole("manager");
  await connection();
  return loadDetail(id, `q.status <> 'draft' AND ${inTeam("q.created_by", 2)}`, [manager.id]);
}

/** Manager: how many of their team's quotations are waiting for a decision. */
export async function countPendingQuotations(): Promise<number> {
  const manager = await requireRole("manager");
  await connection();
  const result = await query<{ n: string }>(
    `SELECT count(*) AS n FROM quotations q
      WHERE q.status = 'submitted' AND ${inTeam("q.created_by", 1)}`,
    [manager.id],
  );
  return Number(result.rows[0]?.n ?? 0);
}

/** Hides internal fields (sales notes, the manager's name and comment) from customers. */
function forCustomer(quotation: QuotationDetail): QuotationDetail {
  return { ...quotation, notes: null, decidedByName: null, decisionComment: null };
}

/** The signed-in customer's customer id. Customer logins always have one (enforced in the DB). */
async function requireCustomerId() {
  const user = await requireRole("customer");
  if (!user.customerId) throw new Error("Customer login is not linked to a customer record.");
  return { user, customerId: user.customerId };
}

/** Customer: one approved quotation belonging to this customer (null otherwise). */
export async function getMyCustomerQuotation(id: string): Promise<QuotationDetail | null> {
  const { customerId } = await requireCustomerId();
  await connection();
  const detail = await loadDetail(id, "q.customer_id = $2 AND q.status = 'approved'", [customerId]);
  return detail ? forCustomer(detail) : null;
}

/**
 * Customer chat data for a given signed-in customer: their company name and their approved
 * quotations in full. Always scoped to `user.customerId`; used by the page and by the live-update
 * endpoint (which checks the session itself).
 */
export async function loadCustomerChat(user: SessionUser): Promise<{
  customerName: string;
  personName: string;
  quotations: ChatQuotation[];
  orders: ChatOrder[];
  messages: ChatMessage[];
}> {
  const customerId = user.customerId;
  if (user.role !== "customer" || !customerId) {
    throw new Error("Customer login is not linked to a customer record.");
  }

  const customer = await query<{ name: string }>("SELECT name FROM customers WHERE id = $1", [
    customerId,
  ]);
  const list = await query<{ id: string }>(
    `SELECT id FROM quotations
      WHERE customer_id = $1 AND status = 'approved'
      ORDER BY (customer_response IS NULL) DESC, decided_at DESC`,
    [customerId],
  );

  const today = todayInDubai();
  const quotations: ChatQuotation[] = [];
  for (const { id } of list.rows) {
    const detail = await loadDetail(id, "q.customer_id = $2 AND q.status = 'approved'", [
      customerId,
    ]);
    if (!detail) continue;
    quotations.push({
      id: detail.id,
      number: detail.number,
      issueDate: detail.issueDate,
      validUntil: detail.validUntil,
      deliveryMethod: detail.deliveryMethod,
      items: detail.items.map((item) => ({
        name: item.name,
        unit: item.unit,
        quantity: item.quantity,
        unitPriceFils: item.unitPriceFils,
        lineTotalFils: item.lineTotalFils,
      })),
      subtotalFils: detail.subtotalFils,
      deliveryChargeFils: detail.deliveryChargeFils,
      vatFils: detail.vatFils,
      totalFils: detail.totalFils,
      customerResponse: detail.customerResponse,
      customerRespondedName: detail.customerRespondedName,
      customerRespondedAt: detail.customerRespondedAt,
      customerComment: detail.customerComment,
      salesOrderEligible: detail.salesOrderEligible,
      expired: detail.customerResponse === null && detail.validUntil < today,
    });
  }

  // Sales orders with their latest payment, so the chat can send the payment link and receipt.
  const orderRows = await query<{
    id: string;
    number: string;
    total_fils: number;
    status: string;
    payment_status: string | null;
    payment_note: string | null;
    changed_at: string | null;
    receipt_payment_id: string | null;
    receipt_number: string | null;
  }>(
    `SELECT so.id, so.number, so.total_fils, so.status,
            lp.status AS payment_status, coalesce(lp.failure_reason, lp.review_comment) AS payment_note,
            vp.id AS receipt_payment_id, vp.receipt_number,
            to_char(coalesce(lp.changed_at, so.decided_at, so.created_at) AT TIME ZONE 'Asia/Dubai',
                    'YYYY-MM-DD HH24:MI') AS changed_at
       FROM sales_orders so
       LEFT JOIN LATERAL (
         SELECT status, failure_reason, review_comment,
                coalesce(verified_at, CASE WHEN status = 'pending_verification'
                                           THEN submitted_at ELSE updated_at END) AS changed_at
           FROM payments
          WHERE sales_order_id = so.id ORDER BY submitted_at DESC LIMIT 1
       ) lp ON true
       LEFT JOIN LATERAL (
         SELECT id, receipt_number FROM payments
          WHERE sales_order_id = so.id AND status = 'verified' LIMIT 1
       ) vp ON true
      WHERE so.customer_id = $1 AND so.status IN ('pending_approval', 'approved', 'rejected', 'paid')
      ORDER BY so.created_at`,
    [customerId],
  );
  const orders: ChatOrder[] = orderRows.rows.flatMap((row) =>
    isChatOrderStatus(row.status)
      ? [
          {
            id: row.id,
            number: row.number,
            totalFils: row.total_fils,
            status: row.status,
            paymentStatus: isChatPaymentStatus(row.payment_status) ? row.payment_status : null,
            paymentNote: row.payment_note,
            ...(row.changed_at ? { at: row.changed_at } : {}),
            receiptPaymentId: row.receipt_payment_id,
            receiptNumber: row.receipt_number,
          },
        ]
      : [],
  );

  return {
    customerName: customer.rows[0]?.name ?? "your company",
    personName: user.fullName,
    quotations,
    orders,
    // Always this customer's own thread (customerId comes from the verified session).
    messages: await loadMessages(customerId),
  };
}

function isChatOrderStatus(value: string): value is ChatOrder["status"] {
  return ["pending_approval", "approved", "rejected", "paid"].includes(value);
}

function isChatPaymentStatus(
  value: string | null,
): value is NonNullable<ChatOrder["paymentStatus"]> {
  return (
    value !== null && ["pending_verification", "verified", "rejected", "failed"].includes(value)
  );
}

/** What the Customer Portal chat page needs (requires a signed-in customer). */
export async function getMyCustomerChat() {
  const { user } = await requireCustomerId();
  await connection();
  return loadCustomerChat(user);
}
