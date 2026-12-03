import { Pill, type PillTone } from "@/components/ui/pill";
import { LEAD_STATUS_LABELS, type LeadStatus } from "@/features/leads/constants";

const TONES: Record<LeadStatus, PillTone> = {
  new: "lime",
  in_progress: "gold",
  qualified: "green",
  disqualified: "red",
};

export function LeadStatusPill({ status }: { status: LeadStatus }) {
  return <Pill tone={TONES[status]}>{LEAD_STATUS_LABELS[status]}</Pill>;
}
