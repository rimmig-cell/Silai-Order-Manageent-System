import { Mail, Phone, Plus } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Pill } from "@/components/ui/pill";
import { Panel } from "@/features/customers/components/profile/panels";
import { dealStage, type customerSummary, type Deal } from "@/features/customers/insights";
import type { Customer } from "@/features/customers/types";
import { formatAED } from "@/lib/money";
import { cn } from "@/lib/utils";

/** What a sales user wants beside a conversation: how to reach them and what is open. */
export function ChatSidebar({
  customer,
  summary,
  deals,
  today,
}: {
  customer: Customer;
  summary: ReturnType<typeof customerSummary>;
  /** Newest first. */
  deals: Deal[];
  today: string;
}) {
  const open = deals.filter((deal) => dealStage(deal, today).kind === "open");
  const action = cn(buttonVariants({ variant: "outline" }), "flex-1");

  return (
    <aside aria-label="Customer at a glance" className="grid content-start gap-3">
      <div className="flex gap-2">
        <a href={`tel:${customer.phone.replace(/\s/g, "")}`} className={action}>
          <Phone aria-hidden /> Call
        </a>
        {customer.email ? (
          <a href={`mailto:${customer.email}`} className={action}>
            <Mail aria-hidden /> Email
          </a>
        ) : null}
        <Link
          href={`/user/quotations/new?customerId=${customer.id}`}
          className={cn(buttonVariants(), "flex-1")}
        >
          <Plus aria-hidden /> New deal
        </Link>
      </div>

      <dl className="grid grid-cols-2 gap-3">
        <div className="bg-ink-panel rounded-2xl p-4 text-white">
          <dt className="text-xs text-white/70">Open pipeline</dt>
          <dd className="mt-1 text-base font-semibold">{formatAED(summary.pipelineFils)}</dd>
        </div>
        <div className="bg-card shadow-soft rounded-2xl border p-4">
          <dt className="text-muted-foreground text-xs">Outstanding</dt>
          <dd className="mt-1 text-base font-semibold">{formatAED(summary.outstandingFils)}</dd>
        </div>
      </dl>

      <Panel id="open-deals" title={`Open deals (${open.length})`}>
        {open.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nothing open. Start a new deal.</p>
        ) : (
          <ul className="divide-y">
            {open.slice(0, 3).map((deal) => {
              const stage = dealStage(deal, today);
              return (
                <li key={deal.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      href={`/user/quotations/${deal.id}`}
                      className="text-primary text-sm font-semibold underline-offset-4 hover:underline"
                    >
                      {deal.number}
                    </Link>
                    <span className="text-sm font-medium">{formatAED(deal.totalFils)}</span>
                  </div>
                  <div className="mt-1">
                    <Pill tone={stage.tone}>{stage.label}</Pill>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </aside>
  );
}
