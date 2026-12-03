import type { PathStep } from "@/features/quotations/path";
import type { StageState } from "@/features/quotations/stages";
import { cn } from "@/lib/utils";

const STATE_TEXT: Record<StageState, string> = {
  done: "completed",
  current: "current stage",
  attention: "current stage, action needed",
  failed: "current stage, stopped",
  upcoming: "not started",
};

const STYLES: Record<StageState, string> = {
  done: "bg-accent text-primary",
  current: "bg-navy text-white",
  attention: "bg-amber-200 text-amber-950",
  failed: "bg-red-700 text-white",
  upcoming: "bg-muted text-muted-foreground",
};

const FULFILMENT = [
  "Payment confirmed",
  "Booked",
  "Tax invoice",
  "Seedling production",
  "Delivered",
];

/** Sales path as chevrons (stacked on small screens), with fulfilment underneath. */
export function DealPath({ steps, paid }: { steps: PathStep[]; paid: boolean }) {
  return (
    <div className="grid gap-4">
      <ol aria-label="Quotation path" className="flex flex-col gap-1 lg:flex-row">
        {steps.map((step, index) => {
          const last = index === steps.length - 1;
          const isCurrent = step.state !== "done" && step.state !== "upcoming";
          const wonHere = last && step.state === "done";
          return (
            <li
              key={step.key}
              aria-current={isCurrent || wonHere ? "step" : undefined}
              className={cn(
                "min-w-0 flex-1 rounded-lg px-4 py-3 leading-snug lg:rounded-none lg:pr-5 lg:pl-6",
                index === 0
                  ? "lg:[clip-path:polygon(0_0,calc(100%-1rem)_0,100%_50%,calc(100%-1rem)_100%,0_100%)]"
                  : "lg:-ml-3 lg:[clip-path:polygon(0_0,calc(100%-1rem)_0,100%_50%,calc(100%-1rem)_100%,0_100%,1rem_50%)]",
                wonHere ? "bg-primary text-white" : STYLES[step.state],
              )}
            >
              <span className="block text-sm font-semibold">{step.title}</span>
              <span className="block text-xs">{step.detail}</span>
              <span className="sr-only"> ({STATE_TEXT[step.state]})</span>
            </li>
          );
        })}
      </ol>

      <section aria-labelledby="fulfilment-heading">
        <h2 id="fulfilment-heading" className="mb-2 text-sm font-medium">
          Fulfilment
        </h2>
        <ol className="grid gap-2 sm:grid-cols-5">
          {FULFILMENT.map((label, index) => {
            const confirmed = index === 0 && paid;
            return (
              <li
                key={label}
                className={cn(
                  "border-t-4 pt-2 text-sm",
                  confirmed ? "border-primary font-medium" : "border-border text-muted-foreground",
                )}
              >
                {label}
                <span className={index === 0 ? "sr-only" : "block text-xs"}>
                  {index > 0 ? "Not tracked yet" : confirmed ? " (completed)" : " (pending)"}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
