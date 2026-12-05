import "server-only";

import { buildReceiptPdf } from "@/features/payments/receipt-pdf";
import type { PaymentMethod } from "@/features/payments/constants";
import { query } from "@/server/db/client";

/** A receipt file plus who it belongs to (so the route can authorise the download). */
export type ReceiptFile = {
  filename: string;
  bytes: Uint8Array;
  customerId: string;
  /** The sales user who prepared the quotation behind the paid order. */
  quotationOwnerId: string;
  /** Who that sales user reports to. */
  managerId: string | null;
};

type ReceiptRow = {
  customer_id: string;
  quotation_owner_id: string;
  manager_id: string | null;
  receipt_number: string;
  number: string;
  order_number: string;
  customer_name: string;
  customer_code: string;
  method: PaymentMethod;
  reference: string | null;
  paid_at: string;
  verifier: string | null;
  simulated: boolean;
  subtotal_fils: number;
  delivery_charge_fils: number;
  vat_fils: number;
  total_fils: number;
  order_id: string;
};

/** Builds the receipt for a VERIFIED payment. Returns null for anything else. */
export async function loadReceipt(paymentId: string): Promise<ReceiptFile | null> {
  const result = await query<ReceiptRow>(
    `SELECT p.customer_id, q.created_by AS quotation_owner_id, sp.manager_id,
            p.receipt_number, p.number, so.number AS order_number, so.id AS order_id,
            c.name AS customer_name, c.code AS customer_code, p.method, p.reference, p.simulated,
            to_char(p.verified_at AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD HH24:MI') AS paid_at,
            u.full_name AS verifier, so.subtotal_fils, so.delivery_charge_fils, so.vat_fils, so.total_fils
       FROM payments p
       JOIN sales_orders so ON so.id = p.sales_order_id
       JOIN quotations q ON q.id = so.quotation_id
       LEFT JOIN staff_profiles sp ON sp.user_id = q.created_by
       JOIN customers c ON c.id = p.customer_id
       LEFT JOIN users u ON u.id = p.verified_by
      WHERE p.id = $1 AND p.status = 'verified' AND p.receipt_number IS NOT NULL`,
    [paymentId],
  );
  const row = result.rows[0];
  if (!row) return null;

  const items = await query<{
    name: string;
    quantity: number;
    unit_price_fils: number;
    line_total_fils: number;
  }>(
    `SELECT name, quantity, unit_price_fils, line_total_fils
       FROM sales_order_items WHERE sales_order_id = $1 ORDER BY position`,
    [row.order_id],
  );

  const bytes = buildReceiptPdf({
    receiptNumber: row.receipt_number,
    paymentNumber: row.number,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    customerCode: row.customer_code,
    method: row.method,
    reference: row.reference,
    paidAt: row.paid_at,
    confirmedBy: row.simulated
      ? "Stripe (simulated demo gateway)"
      : `${row.verifier ?? "Manager"} (Manager)`,
    simulated: row.simulated,
    items: items.rows.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      unitPriceFils: item.unit_price_fils,
      lineTotalFils: item.line_total_fils,
    })),
    subtotalFils: row.subtotal_fils,
    deliveryChargeFils: row.delivery_charge_fils,
    vatFils: row.vat_fils,
    totalFils: row.total_fils,
  });

  return {
    filename: `${row.receipt_number}.pdf`,
    bytes,
    customerId: row.customer_id,
    quotationOwnerId: row.quotation_owner_id,
    managerId: row.manager_id,
  };
}

export type EvidenceDownload = {
  filename: string;
  contentType: string;
  data: Buffer;
  customerId: string;
  managerId: string | null;
};

/** One uploaded evidence file, with the owning customer (for authorisation). */
export async function loadEvidence(
  paymentId: string,
  evidenceId: string,
): Promise<EvidenceDownload | null> {
  const result = await query<{
    filename: string;
    content_type: string;
    data: Buffer;
    customer_id: string;
    manager_id: string | null;
  }>(
    `SELECT e.filename, e.content_type, e.data, p.customer_id, sp.manager_id
       FROM payment_evidence e JOIN payments p ON p.id = e.payment_id
       JOIN sales_orders so ON so.id = p.sales_order_id
       JOIN quotations q ON q.id = so.quotation_id
       LEFT JOIN staff_profiles sp ON sp.user_id = q.created_by
      WHERE e.id = $1 AND e.payment_id = $2`,
    [evidenceId, paymentId],
  );
  const row = result.rows[0];
  return row
    ? {
        filename: row.filename,
        contentType: row.content_type,
        data: row.data,
        customerId: row.customer_id,
        managerId: row.manager_id,
      }
    : null;
}
