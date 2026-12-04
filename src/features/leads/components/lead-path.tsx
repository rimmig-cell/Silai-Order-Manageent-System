import { ChevronPath, type ChevronState, type ChevronStep } from "@/components/ui/chevron-path";
import { LEAD_STATUS_LABELS, type LeadStatus } from "@/features/leads/constants";
import { shortTime } from "@/lib/date";

const STEP_INDEX: Record<LeadStatus, number> = {
  new: 0,
  in_progress: 1,
  qualified: 2,
  disqualified: 2,
};

const DESCRIPTIONS = [
  "Lead recorded and awaiting first contact",
  "Being contacted and assessed",
  "Final decision on the lead",
];

function stateOf(index: number, status: LeadStatus): ChevronState {
  const current = STEP_INDEX[status];
  if (index < current) return "done";
  if (index > current) return "upcoming";
  if (status === "qualified") return "success";
  if (status === "disqualified") return "failed";
  return "current";
}

/** The lead's journey, drawn like the quotation path: New, In progress, then the decision. */
export function LeadPath({
  status,
  events = [],
}: {
  status: LeadStatus;
  /** Stage history; when given, each reached stage shows its time (UAE) instead of a hint. */
  events?: { to: LeadStatus; at: string }[];
}) {
  const decided = status === "qualified" || status === "disqualified";
  const stages: LeadStatus[] = ["new", "in_progress", decided ? status : "qualified"];

  const steps = stages.map((stage, index): ChevronStep => {
    const reached = index <= STEP_INDEX[status];
    const event = reached ? events.find((entry) => entry.to === stage) : undefined;
    return {
      key: String(index),
      title: index === 2 && !decided ? "Qualified / Disqualified" : LEAD_STATUS_LABELS[stage],
      detail: event ? shortTime(event.at) : (DESCRIPTIONS[index] ?? ""),
      state: stateOf(index, status),
      here: index === STEP_INDEX[status],
    };
  });

  return <ChevronPath label="Lead stage" steps={steps} />;
}
