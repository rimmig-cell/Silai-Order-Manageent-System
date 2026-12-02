import { cn } from "@/lib/utils";

const TONES = {
  green: "bg-emerald-100 text-emerald-800 ring-emerald-600/20",
  lime: "bg-lime-100 text-lime-800 ring-lime-600/20",
  gold: "bg-amber-100 text-amber-800 ring-amber-600/20",
  red: "bg-red-100 text-red-800 ring-red-600/20",
  slate: "bg-slate-100 text-slate-700 ring-slate-500/20",
  orange: "bg-orange-100 text-orange-800 ring-orange-600/20",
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
