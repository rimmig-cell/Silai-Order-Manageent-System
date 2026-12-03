import { Check, X } from "lucide-react";

import { LEAD_STATUS_LABELS, type LeadStatus } from "@/features/leads/constants";
import { cn } from "@/lib/utils";

type StepState = "done" | "current" | "upcoming" | "won" | "lost";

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

const STYLES: Record<StepState, { box: string; badge: string }> = {
  done: { box: "border-primary/30 bg-accent", badge: "bg-primary text-white" },
  current: { box: "border-navy bg-navy text-white", badge: "bg-white text-navy" },
  upcoming: { box: "bg-card text-muted-foreground", badge: "bg-muted text-muted-foreground" },
  won: { box: "border-primary bg-primary text-white", badge: "bg-white text-primary" },
  lost: { box: "border-red-700 bg-red-700 text-white", badge: "bg-white text-red-700" },
};

const STATE_TEXT: Record<StepState, string> = {
  done: "completed",
  current: "current stage",
  upcoming: "not started",
  won: "current stage",
  lost: "current stage",
};

function stateOf(index: number, status: LeadStatus): StepState {
  const current = STEP_INDEX[status];
  if (index < current) return "done";
  if (index > current) return "upcoming";
  if (status === "qualified") return "won";
  if (status === "disqualified") return "lost";
  return "current";
}

/** The lead's journey: New, In progress, then Qualified or Disqualified. */
export function LeadPath({ status }: { status: LeadStatus }) {
  const decided = status === "qualified" || status === "disqualified";
  const labels = [
    LEAD_STATUS_LABELS.new,
    LEAD_STATUS_LABELS.in_progress,
    decided ? LEAD_STATUS_LABELS[status] : "Qualified / Disqualified",
  ];

  return (
    <ol aria-label="Lead stage" className="grid gap-2 sm:grid-cols-3">
      {labels.map((label, index) => {
        const state = stateOf(index, status);
        const style = STYLES[state];
        return (
          <li
            key={index}
            aria-current={index === STEP_INDEX[status] ? "step" : undefined}
            className={cn("flex items-center gap-3 rounded-xl border px-4 py-3.5", style.box)}
          >
            <span
              aria-hidden
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                style.badge,
              )}
            >
              {state === "done" || state === "won" ? (
                <Check className="size-4" />
              ) : state === "lost" ? (
                <X className="size-4" />
              ) : (
                index + 1
              )}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block text-sm font-semibold">{label}</span>
              <span className="block text-xs opacity-80">{DESCRIPTIONS[index]}</span>
              <span className="sr-only"> ({STATE_TEXT[state]})</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
