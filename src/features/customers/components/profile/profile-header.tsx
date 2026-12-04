import Link from "next/link";

import { Pill } from "@/components/ui/pill";
import { CUSTOMER_TYPE_LABELS } from "@/features/customers/constants";
import type { Customer } from "@/features/customers/types";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";

export const PROFILE_TABS = [
  { id: "overview", label: "Overview" },
  { id: "deals", label: "Deals" },
  { id: "orders", label: "Orders and payments" },
  { id: "conversations", label: "Conversations" },
  { id: "documents", label: "Documents" },
  { id: "activity", label: "Activity" },
] as const;
export type ProfileTab = (typeof PROFILE_TABS)[number]["id"];

export function initials(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "bg-navy flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export function ProfileTabs({ customerId, active }: { customerId: string; active: ProfileTab }) {
  return (
    <nav aria-label="Customer sections" className="flex flex-wrap gap-2">
      {PROFILE_TABS.map((tab) => (
        <Link
          key={tab.id}
          href={`/user/customers/${customerId}?tab=${tab.id}`}
          aria-current={tab.id === active ? "page" : undefined}
          className={cn(
            "focus-visible:ring-ring/50 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:outline-none",
            tab.id === active
              ? "bg-navy border-navy text-white"
              : "bg-card text-foreground hover:bg-accent",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

export function ProfileHeader({
  customer,
  since,
  compact = false,
}: {
  customer: Customer;
  since: string | null;
  /** A shorter card for tabs that need the height, such as the chat. */
  compact?: boolean;
}) {
  const chips = [
    customer.code,
    customer.emirate,
    ...(since ? [`Customer since ${formatDate(since)}`] : []),
  ];
  const contact = customer.contactPerson ?? customer.name;

  return (
    <header
      className={cn(
        "bg-card shadow-soft flex flex-wrap items-center gap-5 rounded-2xl border",
        compact ? "px-4 py-3" : "p-5 sm:p-6",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "bg-primary flex shrink-0 items-center justify-center rounded-2xl font-semibold text-white",
          compact ? "size-12 text-base" : "size-20 text-2xl",
        )}
      >
        {initials(customer.name)}
      </span>
      <div className="min-w-0 flex-1">
        <h1
          className={cn(
            "text-navy font-semibold tracking-tight [overflow-wrap:anywhere]",
            compact ? "text-lg" : "text-2xl sm:text-3xl",
          )}
        >
          {customer.name}
        </h1>
        <ul
          className={cn("flex flex-wrap items-center gap-2", compact ? "mt-1" : "mt-2")}
          aria-label="Customer facts"
        >
          <li>
            <Pill tone="lime">{CUSTOMER_TYPE_LABELS[customer.customerType]}</Pill>
          </li>
          {chips.map((chip) => (
            <li
              key={chip}
              className="bg-muted text-muted-foreground rounded-lg px-2.5 py-1 text-sm"
            >
              {chip}
            </li>
          ))}
        </ul>
      </div>
      <div className={cn("flex-wrap items-center gap-5", compact ? "hidden xl:flex" : "flex")}>
        <div>
          <p className={cn("text-muted-foreground mb-1 text-sm", compact && "sr-only")}>
            Main contact
          </p>
          <p className="flex items-center gap-2.5 font-semibold">
            <Avatar name={contact} />
            <span className="leading-tight">
              {contact}
              <span className="text-muted-foreground block text-sm font-normal">
                {customer.phone}
              </span>
            </span>
          </p>
        </div>
      </div>
    </header>
  );
}
