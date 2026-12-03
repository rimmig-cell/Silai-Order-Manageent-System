import { Sprout } from "lucide-react";

import { cn } from "@/lib/utils";

/** Generic leaf mark in the brand colours (a placeholder, not Silal's official logo). */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "shadow-navy/25 inline-flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-md ring-1 ring-white/20",
        className,
      )}
    >
      <Sprout className="size-[55%]" />
    </span>
  );
}
