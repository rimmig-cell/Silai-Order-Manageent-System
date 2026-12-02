import { Pill, type PillTone } from "@/components/ui/pill";
import { QUOTATION_STATUS_LABELS } from "@/features/quotations/constants";
import type { QuotationListItem } from "@/features/quotations/types";

const TONE: Record<QuotationListItem["status"], PillTone> = {
  draft: "slate",
  submitted: "gold",
  approved: "green",
  rejected: "red",
};

/** The customer's answer to an approved quotation (or that we are still waiting for it). */
export function ResponsePill({
  response,
  viewer = "staff",
}: {
  response: QuotationListItem["customerResponse"];
  viewer?: "staff" | "customer";
}) {
  if (response === "accepted") return <Pill tone="green">Accepted</Pill>;
  if (response === "rejected") return <Pill tone="red">Rejected</Pill>;
  return (
    <Pill tone="gold">
      {viewer === "customer" ? "Awaiting your response" : "Awaiting customer"}
    </Pill>
  );
}

export function QuotationStatusBadge({
  status,
  isExpired,
  customerResponse = null,
  viewer = "staff",
}: Pick<QuotationListItem, "status" | "isExpired"> & {
  customerResponse?: QuotationListItem["customerResponse"];
  viewer?: "staff" | "customer";
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Pill tone={TONE[status]}>{QUOTATION_STATUS_LABELS[status]}</Pill>
      {status === "approved" ? <ResponsePill response={customerResponse} viewer={viewer} /> : null}
      {isExpired ? <Pill tone="orange">Expired</Pill> : null}
    </span>
  );
}
