import { cn } from "@/lib/utils";

/**
 * Status chips use one semantic scale across every portal:
 * green = done/approved, lime = in progress (navy-blue info), gold = waiting/attention,
 * orange = needs action soon, red = rejected/failed, slate = neutral/closed.
 */
const TONES = {
  green: "bg-emerald-50 text-emerald-800 ring-emerald-600/25",
  lime: "bg-blue-50 text-blue-900 ring-blue-700/20",
  gold: "bg-amber-50 text-amber-900 ring-amber-600/25",
  red: "bg-red-50 text-red-800 ring-red-600/25",
  slate: "bg-slate-100 text-slate-700 ring-slate-500/20",
  orange: "bg-orange-50 text-orange-900 ring-orange-600/25",
} as const;

export type PillTone = keyof typeof TONES;

/** Small coloured status label with a leading dot. */
export function Pill({
  tone,
  children,
  className,
}: {
  tone: PillTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        TONES[tone],
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
