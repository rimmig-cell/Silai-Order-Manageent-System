export const ORDER_STATUSES = [
  "draft",
  "pending_approval",
  "approved",
  "rejected",
  "paid",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  draft: "Draft",
  pending_approval: "Pending approval",
  approved: "Approved",
  rejected: "Rejected",
  paid: "Paid",
};

export const ORDER_EVENTS = [
  "created",
  "sent_for_approval",
  "approved",
  "rejected",
  "payment_submitted",
  "payment_verified",
  "payment_rejected",
  "payment_failed",
  "paid",
] as const;
export type OrderEventName = (typeof ORDER_EVENTS)[number];

export const ORDER_EVENT_LABELS: Record<OrderEventName, string> = {
  created: "Sales order created",
  sent_for_approval: "Sent to the Manager for approval",
  approved: "Approved by the Manager",
  rejected: "Rejected by the Manager",
  payment_submitted: "Payment submitted",
  payment_verified: "Payment verified",
  payment_rejected: "Payment rejected",
  payment_failed: "Payment failed",
  paid: "Order paid",
};
