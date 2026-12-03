import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** A headline number with an icon, used on the portal dashboards. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "green",
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: "green" | "lime" | "gold" | "red" | "slate";
}) {
  // Flat, quiet tiles: colour only carries meaning (green good, blue info, amber waiting, red bad).
  const tones = {
    green: { tile: "bg-emerald-50 text-emerald-700", bar: "bg-emerald-500" },
    lime: { tile: "bg-blue-50 text-blue-800", bar: "bg-blue-600" },
    gold: { tile: "bg-amber-50 text-amber-700", bar: "bg-amber-500" },
    red: { tile: "bg-red-50 text-red-700", bar: "bg-red-500" },
    slate: { tile: "bg-slate-100 text-slate-700", bar: "bg-slate-400" },
  } as const;

  return (
    <div className="bg-card shadow-soft group hover:border-navy/20 relative overflow-hidden rounded-2xl border p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <span
        aria-hidden
        className={cn("absolute inset-y-4 left-0 w-1 rounded-r-full", tones[tone].bar)}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            {label}
          </p>
          <p className="tabular mt-2 truncate text-3xl font-semibold tracking-tight">{value}</p>
          {hint ? <p className="text-muted-foreground mt-1.5 text-xs">{hint}</p> : null}
        </div>
        <span
          aria-hidden
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-xl",
            tones[tone].tile,
          )}
        >
          <Icon className="size-5" />
        </span>
      </div>
    </div>
  );
}
