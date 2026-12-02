import { ArrowUpRight, type LucideIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

/** A large clickable card for common actions on a dashboard. */
export function QuickLink({
  href,
  title,
  description,
  icon: Icon,
}: {
  href: Route;
  title: string;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <Link
      href={href}
      className="group bg-card hover:border-primary/40 shadow-soft relative flex items-center gap-4 overflow-hidden rounded-2xl border p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
    >
      <span
        aria-hidden
        className="from-primary/0 to-primary/[0.06] absolute inset-0 bg-gradient-to-r opacity-0 transition-opacity group-hover:opacity-100"
      />
      <span className="bg-secondary text-secondary-foreground group-hover:bg-primary group-hover:text-primary-foreground relative flex size-12 shrink-0 items-center justify-center rounded-xl transition-colors">
        <Icon className="size-6" aria-hidden />
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="text-muted-foreground block text-sm">{description}</span>
      </span>
      <ArrowUpRight
        className="text-muted-foreground group-hover:text-primary relative size-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        aria-hidden
      />
    </Link>
  );
}
