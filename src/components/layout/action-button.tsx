import { ArrowRight, type LucideIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { cn } from "@/lib/utils";

const TONES = {
  green: "from-primary to-emerald-800",
  navy: "from-navy to-ink",
} as const;

/** A prominent, content-width call-to-action button for a portal overview. */
export function ActionButton({
  href,
  label,
  icon: Icon,
  tone,
}: {
  href: Route;
  label: string;
  icon: LucideIcon;
  tone: keyof typeof TONES;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group shadow-soft focus-visible:ring-ring/50 inline-flex h-12 w-fit items-center gap-2.5 rounded-full bg-gradient-to-br pr-4 pl-1.5 text-base font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:ring-3 focus-visible:outline-none motion-reduce:transform-none",
        TONES[tone],
      )}
    >
      <span
        aria-hidden
        className="flex size-9 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25"
      >
        <Icon className="size-5" />
      </span>
      {label}
      <ArrowRight
        className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
        aria-hidden
      />
    </Link>
  );
}
