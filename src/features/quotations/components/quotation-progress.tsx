import { AlertTriangle, Check, X } from "lucide-react";

import { Pill, type PillTone } from "@/components/ui/pill";
import type { QuotationProgress, StageState } from "@/features/quotations/stages";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";

const OUTCOMES: Record<QuotationProgress["outcome"], { label: string; tone: PillTone }> = {
  in_progress: { label: "In progress", tone: "lime" },
  action_needed: { label: "Action needed", tone: "gold" },
  stopped: { label: "Closed", tone: "red" },
  completed: { label: "Completed", tone: "green" },
};

const STYLES: Record<StageState, { marker: string; title: string; status: string }> = {
  done: {
    marker: "border-primary bg-primary text-white",
    title: "text-foreground",
    status: "text-primary",
  },
  current: {
    marker: "border-navy bg-navy text-white ring-4 ring-navy/15",
    title: "text-navy",
    status: "text-navy font-medium",
  },
  attention: {
    marker: "border-amber-600 bg-amber-50 text-amber-900 ring-4 ring-amber-500/20",
    title: "text-foreground",
    status: "text-amber-900 font-medium",
  },
  failed: {
    marker: "border-red-700 bg-red-700 text-white ring-4 ring-red-600/15",
    title: "text-foreground",
    status: "text-red-800 font-medium",
  },
  upcoming: {
    marker: "border-border bg-card text-muted-foreground",
    title: "text-muted-foreground",
    status: "text-muted-foreground",
  },
};

const STATE_TEXT: Record<StageState, string> = {
  done: "completed",
  current: "current stage",
  attention: "current stage, action needed",
  failed: "current stage, stopped",
  upcoming: "not started",
};

/** Formal five-stage tracker shown above a quotation: across on desktop, down on small screens. */
export function QuotationProgressTracker({ progress }: { progress: QuotationProgress }) {
  const { stages, position, outcome, nextStep } = progress;
  const here = stages[position - 1];
  const { label, tone } = OUTCOMES[outcome];

  return (
    <section
      aria-labelledby="progress-heading"
      className="bg-card shadow-soft mb-6 overflow-hidden rounded-3xl border"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-4 sm:px-8">
        <div>
          <h2 id="progress-heading" className="text-navy text-base font-semibold">
            Quotation progress
          </h2>
          <p className="text-muted-foreground text-sm">
            Stage {position} of {stages.length}: {here?.title}
          </p>
        </div>
        <Pill tone={tone}>{label}</Pill>
      </div>

      <ol aria-label="Quotation stages" className="flex flex-col px-6 py-6 lg:flex-row lg:px-4">
        {stages.map((stage, index) => {
          const style = STYLES[stage.state];
          const last = index === stages.length - 1;
          return (
            <li
              key={stage.key}
              aria-current={index === position - 1 ? "step" : undefined}
              className={cn(
                "relative flex flex-1 gap-4 lg:flex-col lg:items-center lg:gap-3 lg:px-2 lg:pb-0 lg:text-center",
                !last && "pb-6",
              )}
            >
              {!last ? (
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-9 bottom-0 left-4.5 w-0.5 lg:top-4.5 lg:bottom-auto lg:left-[calc(50%+1.5rem)] lg:h-0.5 lg:w-[calc(100%-3rem)]",
                    stage.state === "done" ? "bg-primary" : "bg-border",
                  )}
                />
              ) : null}
              <span
                aria-hidden
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold",
                  style.marker,
                )}
              >
                {stage.state === "done" ? (
                  <Check className="size-4" />
                ) : stage.state === "failed" ? (
                  <X className="size-4" />
                ) : stage.state === "attention" ? (
                  <AlertTriangle className="size-4" />
                ) : (
                  index + 1
                )}
              </span>
              <span className="min-w-0 leading-snug">
                <span className={cn("block text-sm font-semibold", style.title)}>
                  {stage.title}
                </span>
                <span className={cn("block text-xs", style.status)}>{stage.statusText}</span>
                {stage.date ? (
                  <span className="text-muted-foreground block text-xs">
                    {formatDate(stage.date)}
                  </span>
                ) : null}
                <span className="sr-only"> ({STATE_TEXT[stage.state]})</span>
              </span>
            </li>
          );
        })}
      </ol>

      <p className="bg-muted/40 border-t px-6 py-3.5 text-sm sm:px-8">
        <span className="text-navy font-semibold">
          {outcome === "completed" || outcome === "stopped" ? "Outcome: " : "Next step: "}
        </span>
        {nextStep}
      </p>
    </section>
  );
}
