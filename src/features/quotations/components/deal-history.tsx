import { AlertTriangle, Check, X } from "lucide-react";

import { Panel } from "@/features/customers/components/profile/panels";
import type { buildDealHistory, HistoryState } from "@/features/quotations/history";
import { shortTime } from "@/lib/date";
import { cn } from "@/lib/utils";

const STYLES: Record<HistoryState, { marker: string; line: string; card: string; label: string }> =
  {
    done: {
      marker: "border-primary bg-primary text-white",
      line: "bg-primary",
      card: "",
      label: "Completed",
    },
    current: {
      marker: "border-navy bg-navy text-white ring-4 ring-navy/15",
      line: "bg-border",
      card: "bg-secondary",
      label: "You are here",
    },
    attention: {
      marker: "border-amber-600 bg-amber-100 text-amber-900 ring-4 ring-amber-500/20",
      line: "bg-border",
      card: "bg-amber-50",
      label: "Action needed",
    },
    failed: {
      marker: "border-red-700 bg-red-700 text-white ring-4 ring-red-600/15",
      line: "bg-border",
      card: "bg-red-50",
      label: "Stopped here",
    },
    remaining: {
      marker: "border-border bg-card text-muted-foreground border-dashed",
      line: "bg-border",
      card: "",
      label: "Remaining",
    },
  };

/** The whole process as a vertical path: steps covered, the current one and those remaining. */
export function DealHistory({ history }: { history: ReturnType<typeof buildDealHistory> }) {
  const { steps, completed, total, remaining, closed } = history;
  const percent = Math.round((completed / total) * 100);

  return (
    <Panel
      id="deal-history"
      title="Deal history"
      aside={
        <p className="text-muted-foreground text-sm">
          <span className="text-primary font-semibold">{completed}</span> of {total} steps completed
          {closed ? " · closed" : remaining > 0 ? ` · ${remaining} remaining` : ""}
        </p>
      }
    >
      <div
        role="progressbar"
        aria-label="Deal progress"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="bg-muted mb-3 h-1.5 overflow-hidden rounded-full"
      >
        <div className="bg-primary h-full rounded-full" style={{ width: `${percent}%` }} />
      </div>

      <ol aria-label="Process steps">
        {steps.map((step, index) => {
          const style = STYLES[step.state];
          const here = step.state !== "done" && step.state !== "remaining";
          return (
            <li
              key={step.key}
              aria-current={here ? "step" : undefined}
              className="relative flex gap-2.5 pb-0.5 last:pb-0"
            >
              {index < steps.length - 1 ? (
                <span
                  aria-hidden
                  className={cn("absolute top-7 -bottom-1 left-[0.6875rem] w-0.5", style.line)}
                />
              ) : null}
              <span
                aria-hidden
                className={cn(
                  "z-10 mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-semibold",
                  style.marker,
                )}
              >
                {step.state === "done" ? (
                  <Check className="size-3" />
                ) : step.state === "failed" ? (
                  <X className="size-3" />
                ) : step.state === "attention" ? (
                  <AlertTriangle className="size-3" />
                ) : (
                  index + 1
                )}
              </span>
              <div className={cn("min-w-0 flex-1 rounded-lg px-2.5 py-1 leading-snug", style.card)}>
                <div className="flex flex-wrap items-center justify-between gap-x-3">
                  <p
                    className={cn(
                      "text-sm font-semibold",
                      step.state === "remaining" && "text-muted-foreground",
                    )}
                  >
                    {step.title}
                  </p>
                  <p
                    className={cn(
                      "text-xs",
                      here ? "text-foreground font-semibold" : "text-muted-foreground",
                    )}
                  >
                    {step.at ? shortTime(step.at) : style.label}
                  </p>
                </div>
                <p className="text-muted-foreground text-xs [overflow-wrap:anywhere]">
                  {step.detail}
                  {step.at ? <span className="sr-only"> ({style.label})</span> : null}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
