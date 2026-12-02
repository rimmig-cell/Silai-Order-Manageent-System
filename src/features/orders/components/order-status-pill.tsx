import { Pill, type PillTone } from "@/components/ui/pill";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/features/orders/constants";

const TONE: Record<OrderStatus, PillTone> = {
  draft: "slate",
  pending_approval: "gold",
  approved: "green",
  rejected: "red",
  paid: "lime",
};

export function OrderStatusPill({ status }: { status: OrderStatus }) {
  return <Pill tone={TONE[status]}>{ORDER_STATUS_LABELS[status]}</Pill>;
}
