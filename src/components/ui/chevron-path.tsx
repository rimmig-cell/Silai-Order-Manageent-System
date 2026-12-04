import { cn } from "@/lib/utils";

export type ChevronState = "done" | "current" | "success" | "attention" | "failed" | "upcoming";

export type ChevronStep = {
  key: string;
  title: string;
  detail: string;
  state: ChevronState;
  /** Marks the step the record is at. */
  here: boolean;
};

const STYLES: Record<ChevronState, string> = {
  done: "bg-accent text-primary",
  current: "bg-navy text-white",
  success: "bg-primary text-white",
  attention: "bg-amber-200 text-amber-950",
  failed: "bg-red-700 text-white",
  upcoming: "bg-muted text-muted-foreground",
};

const STATE_TEXT: Record<ChevronState, string> = {
  done: "completed",
  current: "current stage",
  success: "current stage, completed",
  attention: "current stage, action needed",
  failed: "current stage, stopped",
  upcoming: "not started",
};

/** A journey drawn as arrow-shaped steps: across on large screens, stacked on small ones. */
export function ChevronPath({ label, steps }: { label: string; steps: ChevronStep[] }) {
  return (
    <ol aria-label={label} className="flex flex-col gap-1 lg:flex-row">
      {steps.map((step, index) => (
        <li
          key={step.key}
          aria-current={step.here ? "step" : undefined}
          className={cn(
            "min-w-0 flex-1 rounded-lg px-4 py-3 leading-snug lg:rounded-none lg:pr-5 lg:pl-6",
            index === 0
              ? "lg:[clip-path:polygon(0_0,calc(100%-1rem)_0,100%_50%,calc(100%-1rem)_100%,0_100%)]"
              : "lg:-ml-3 lg:[clip-path:polygon(0_0,calc(100%-1rem)_0,100%_50%,calc(100%-1rem)_100%,0_100%,1rem_50%)]",
            STYLES[step.state],
          )}
        >
          <span className="block text-sm font-semibold">{step.title}</span>
          <span className="block text-xs">{step.detail}</span>
          <span className="sr-only"> ({STATE_TEXT[step.state]})</span>
        </li>
      ))}
    </ol>
  );
}
