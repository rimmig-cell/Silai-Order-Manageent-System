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
  const tones = {
    green: "from-emerald-500 to-green-700",
    lime: "from-lime-400 to-emerald-500",
    gold: "from-amber-400 to-orange-500",
    red: "from-rose-400 to-red-600",
    slate: "from-slate-400 to-slate-600",
  } as const;

  return (
    <div className="bg-card shadow-soft group relative overflow-hidden rounded-2xl border p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
      <span
        aria-hidden
        className={cn("absolute inset-x-0 top-0 h-1 bg-gradient-to-r", tones[tone])}
      />
      <span
        aria-hidden
        className={cn(
          "absolute -top-10 -right-10 size-32 rounded-full bg-gradient-to-br opacity-[0.07] transition-opacity group-hover:opacity-[0.12]",
          tones[tone],
        )}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            {label}
          </p>
          <p className="font-display mt-2.5 truncate text-3xl font-semibold tracking-tight">
            {value}
          </p>
          {hint ? <p className="text-muted-foreground mt-1.5 text-xs">{hint}</p> : null}
        </div>
        <span
          aria-hidden
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md",
            tones[tone],
          )}
        >
          <Icon className="size-5" />
        </span>
      </div>
    </div>
  );
}
