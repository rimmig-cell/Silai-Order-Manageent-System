import { Pill, type PillTone } from "@/components/ui/pill";
import { PAYMENT_STATUS_LABELS, type PaymentStatus } from "@/features/payments/constants";

const TONE: Record<PaymentStatus, PillTone> = {
  pending_verification: "gold",
  verified: "green",
  rejected: "red",
  failed: "red",
};

export function PaymentStatusPill({ status }: { status: PaymentStatus }) {
  return <Pill tone={TONE[status]}>{PAYMENT_STATUS_LABELS[status]}</Pill>;
}
