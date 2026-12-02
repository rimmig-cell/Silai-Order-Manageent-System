import "server-only";

import type { PoolClient } from "pg";

import { calculateMargin } from "@/lib/pricing";

export type OrderActor = {
  id: string | null;
  name: string;
  role: "customer" | "manager" | "system";
};

export type OrderEventName =
  | "created"
  | "sent_for_approval"
  | "approved"
  | "rejected"
  | "payment_submitted"
  | "payment_verified"
  | "payment_rejected"
  | "payment_failed"
  | "paid";

/** Appends a row to the order's history. History is append-only. */
export async function addOrderEvent(
  client: PoolClient,
  orderId: string,
  event: OrderEventName,
  actor: OrderActor,
  comment: string | null = null,
): Promise<void> {
  await client.query(
    `INSERT INTO sales_order_events (sales_order_id, event, actor_id, actor_name, actor_role, comment, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, clock_timestamp())`,
    [orderId, event, actor.id, actor.name, actor.role, comment],
  );
}

type QuotationRow = {
  number: string;
  customer_id: string;
  delivery_method: string;
  subtotal_fils: number;
  delivery_charge_fils: number;
  vat_fils: number;
  total_fils: number;
};

type ItemRow = {
  product_id: string;
  position: number;
  sku: string;
  name: string;
  unit: string;
  quantity: number;
  unit_price_fils: number;
  line_total_fils: number;
  unit_cost_fils: number;
};

/**
 * Creates the sales order for an ACCEPTED quotation and sends it to the Manager for approval.
 * Runs inside the caller's transaction, so accepting a quotation and creating its order succeed or
 * fail together. Products, quantities, prices, delivery charge and VAT are carried forward, and
 * each product's cost is snapshotted to calculate gross margin. Returns null if the quotation is
 * not accepted or already has an order (there is at most one order per quotation).
 */
export async function createSalesOrderFromQuotation(
  client: PoolClient,
  quotationId: string,
  actor: OrderActor,
): Promise<{ id: string; number: string } | null> {
  const quotation = await client.query<QuotationRow>(
    `SELECT number, customer_id, delivery_method, subtotal_fils, delivery_charge_fils, vat_fils, total_fils
       FROM quotations
      WHERE id = $1 AND status = 'approved' AND customer_response = 'accepted'`,
    [quotationId],
  );
  const q = quotation.rows[0];
  if (!q) return null;

  const items = await client.query<ItemRow>(
    `SELECT qi.product_id, qi.position, qi.sku, qi.name, qi.unit, qi.quantity,
            qi.unit_price_fils, qi.line_total_fils, p.cost_price_fils AS unit_cost_fils
       FROM quotation_items qi JOIN products p ON p.id = qi.product_id
      WHERE qi.quotation_id = $1 ORDER BY qi.position`,
    [quotationId],
  );

  const costTotal = items.rows.reduce((sum, row) => sum + row.unit_cost_fils * row.quantity, 0);
  const margin = calculateMargin(q.subtotal_fils, costTotal);

  const inserted = await client.query<{ id: string; number: string }>(
    `INSERT INTO sales_orders
       (quotation_id, customer_id, delivery_method, status, subtotal_fils, delivery_charge_fils,
        vat_fils, total_fils, cost_total_fils, gross_margin_fils, gross_margin_bps)
     VALUES ($1, $2, $3, 'draft', $4, $5, $6, $7, $8, $9, $10)
     ON CONFLICT (quotation_id) DO NOTHING
     RETURNING id, number`,
    [
      quotationId,
      q.customer_id,
      q.delivery_method,
      q.subtotal_fils,
      q.delivery_charge_fils,
      q.vat_fils,
      q.total_fils,
      costTotal,
      margin.marginFils,
      margin.bps,
    ],
  );
  const order = inserted.rows[0];
  if (!order) return null;

  for (const row of items.rows) {
    await client.query(
      `INSERT INTO sales_order_items
         (sales_order_id, product_id, position, sku, name, unit, quantity,
          unit_price_fils, unit_cost_fils, line_total_fils, line_cost_fils)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        order.id,
        row.product_id,
        row.position,
        row.sku,
        row.name,
        row.unit,
        row.quantity,
        row.unit_price_fils,
        row.unit_cost_fils,
        row.line_total_fils,
        row.unit_cost_fils * row.quantity,
      ],
    );
  }

  await addOrderEvent(
    client,
    order.id,
    "created",
    actor,
    `Sales order created from accepted quotation ${q.number}`,
  );
  await client.query(
    "UPDATE sales_orders SET status = 'pending_approval', updated_at = now() WHERE id = $1",
    [order.id],
  );
  await addOrderEvent(
    client,
    order.id,
    "sent_for_approval",
    { id: null, name: "System", role: "system" },
    "Sent to the Manager for approval",
  );

  return order;
}
