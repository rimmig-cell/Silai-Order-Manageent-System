import type { OrderEventName, OrderStatus } from "@/features/orders/constants";

export type OrderListItem = {
  id: string;
  number: string;
  quotationNumber: string;
  customerName: string;
  status: OrderStatus;
  totalFils: number;
  /** Only populated for roles allowed to see margin (Manager). */
  grossMarginBps: number | null;
  createdAt: string;
};

export type OrderItem = {
  id: string;
  sku: string;
  name: string;
  unit: string;
  quantity: number;
  unitPriceFils: number;
  lineTotalFils: number;
  /** Cost fields are only set for roles allowed to see cost (Manager). */
  unitCostFils: number | null;
  lineCostFils: number | null;
};

export type OrderEvent = {
  id: string;
  event: OrderEventName;
  actorName: string;
  actorRole: string;
  comment: string | null;
  /** "YYYY-MM-DD HH:MM" in UAE time. */
  at: string;
};

export type OrderDetail = {
  id: string;
  number: string;
  quotationId: string;
  quotationNumber: string;
  customerName: string;
  customerCode: string;
  deliveryMethodName: string;
  status: OrderStatus;
  subtotalFils: number;
  deliveryChargeFils: number;
  vatFils: number;
  totalFils: number;
  createdAt: string;
  decidedByName: string | null;
  decidedAt: string | null;
  decisionComment: string | null;
  /** Cost and margin: null unless the viewer may see them (Manager). */
  costTotalFils: number | null;
  grossMarginFils: number | null;
  grossMarginBps: number | null;
  items: OrderItem[];
  events: OrderEvent[];
};
