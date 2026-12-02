import "server-only";

import {
  ORDER_EVENTS,
  ORDER_STATUSES,
  type OrderEventName,
  type OrderStatus,
} from "@/features/orders/constants";
import type { OrderDetail, OrderEvent, OrderItem, OrderListItem } from "@/features/orders/types";
import { query } from "@/server/db/client";

type ListRow = {
  id: string;
  number: string;
  quotation_number: string;
  customer_name: string;
  status: string;
  total_fils: number;
  gross_margin_bps: number;
  created_at: string;
};

type DetailRow = ListRow & {
  quotation_id: string;
  customer_code: string;
  delivery_method_name: string;
  subtotal_fils: number;
  delivery_charge_fils: number;
  vat_fils: number;
  decided_by_name: string | null;
  decided_at: string | null;
  decision_comment: string | null;
  cost_total_fils: number;
  gross_margin_fils: number;
};

type ItemRow = {
  id: string;
  sku: string;
  name: string;
  unit: string;
  quantity: number;
  unit_price_fils: number;
  line_total_fils: number;
  unit_cost_fils: number;
  line_cost_fils: number;
};

type EventRow = {
  id: string;
  event: string;
  actor_name: string;
  actor_role: string;
  comment: string | null;
  at: string;
};

/** Who is looking: decides which fields are returned (cost/margin, staff names, comments). */
export type OrderAudience = "manager" | "customer";

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

function isOrderEvent(value: string): value is OrderEventName {
  return (ORDER_EVENTS as readonly string[]).includes(value);
}

export const ORDER_LIST_SELECT = `
  so.id, so.number, q.number AS quotation_number, c.name AS customer_name, so.status,
  so.total_fils, so.gross_margin_bps,
  to_char(so.created_at AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD HH24:MI') AS created_at`;

export const ORDER_LIST_FROM = `
  FROM sales_orders so
  JOIN quotations q ON q.id = so.quotation_id
  JOIN customers c ON c.id = so.customer_id`;

export function toOrderListItem(row: ListRow, audience: OrderAudience): OrderListItem {
  return {
    id: row.id,
    number: row.number,
    quotationNumber: row.quotation_number,
    customerName: row.customer_name,
    status: isOrderStatus(row.status) ? row.status : "draft",
    totalFils: row.total_fils,
    grossMarginBps: audience === "manager" ? row.gross_margin_bps : null,
    createdAt: row.created_at,
  };
}

/**
 * Loads one sales order with its items and history. `condition` MUST be a fixed SQL fragment
 * (values go in `params`, starting at $2). Cost and margin are only returned to the Manager.
 * Customers also do not see staff names or comments in the history.
 */
export async function loadOrderDetail(
  id: string,
  condition: string,
  params: unknown[],
  audience: OrderAudience,
): Promise<OrderDetail | null> {
  const result = await query<DetailRow>(
    `SELECT ${ORDER_LIST_SELECT}, so.quotation_id, c.code AS customer_code,
            d.name AS delivery_method_name, so.subtotal_fils, so.delivery_charge_fils, so.vat_fils,
            u.full_name AS decided_by_name,
            to_char(so.decided_at AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD HH24:MI') AS decided_at,
            so.decision_comment, so.cost_total_fils, so.gross_margin_fils
       ${ORDER_LIST_FROM}
       JOIN delivery_methods d ON d.code = so.delivery_method
       LEFT JOIN users u ON u.id = so.decided_by
      WHERE so.id = $1 AND ${condition}`,
    [id, ...params],
  );
  const row = result.rows[0];
  if (!row) return null;

  const [items, events] = await Promise.all([
    query<ItemRow>(
      `SELECT id, sku, name, unit, quantity, unit_price_fils, line_total_fils, unit_cost_fils, line_cost_fils
         FROM sales_order_items WHERE sales_order_id = $1 ORDER BY position`,
      [id],
    ),
    query<EventRow>(
      `SELECT id, event, actor_name, actor_role, comment,
              to_char(created_at AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD HH24:MI') AS at
         FROM sales_order_events WHERE sales_order_id = $1 ORDER BY created_at, event`,
      [id],
    ),
  ]);

  const showCost = audience === "manager";
  const showStaff = audience !== "customer";

  const mappedItems: OrderItem[] = items.rows.map((item) => ({
    id: item.id,
    sku: item.sku,
    name: item.name,
    unit: item.unit,
    quantity: item.quantity,
    unitPriceFils: item.unit_price_fils,
    lineTotalFils: item.line_total_fils,
    unitCostFils: showCost ? item.unit_cost_fils : null,
    lineCostFils: showCost ? item.line_cost_fils : null,
  }));

  const mappedEvents: OrderEvent[] = events.rows.flatMap((event) =>
    isOrderEvent(event.event)
      ? [
          {
            id: event.id,
            event: event.event,
            actorName:
              showStaff || event.actor_role === "customer" ? event.actor_name : "Silal team",
            actorRole: event.actor_role,
            comment: showStaff ? event.comment : null,
            at: event.at,
          },
        ]
      : [],
  );

  return {
    id: row.id,
    number: row.number,
    quotationId: row.quotation_id,
    quotationNumber: row.quotation_number,
    customerName: row.customer_name,
    customerCode: row.customer_code,
    deliveryMethodName: row.delivery_method_name,
    status: isOrderStatus(row.status) ? row.status : "draft",
    subtotalFils: row.subtotal_fils,
    deliveryChargeFils: row.delivery_charge_fils,
    vatFils: row.vat_fils,
    totalFils: row.total_fils,
    createdAt: row.created_at,
    decidedByName: showStaff ? row.decided_by_name : null,
    decidedAt: row.decided_at,
    decisionComment: showStaff ? row.decision_comment : null,
    costTotalFils: showCost ? row.cost_total_fils : null,
    grossMarginFils: showCost ? row.gross_margin_fils : null,
    grossMarginBps: showCost ? row.gross_margin_bps : null,
    items: mappedItems,
    events: mappedEvents,
  };
}
