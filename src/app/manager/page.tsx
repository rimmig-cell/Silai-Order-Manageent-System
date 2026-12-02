import {
  BadgeCheck,
  ClipboardList,
  Handshake,
  Hourglass,
  PackageCheck,
  Wallet,
  XCircle,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PortalOverview } from "@/components/layout/portal-overview";
import { QuickLink } from "@/components/layout/quick-link";
import { buttonVariants } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { getManagerStats } from "@/features/dashboard/queries";
import { getPaymentStats } from "@/features/payments/queries";
import { formatAED } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Manager | Silal Sales-to-Cash" };

async function ManagerStats() {
  const [stats, payments] = await Promise.all([getManagerStats(), getPaymentStats()]);
  return (
    <>
      <section
        aria-label="Awaiting review"
        className="bg-card shadow-soft flex flex-wrap items-center justify-between gap-4 rounded-3xl border p-6"
      >
        <div>
          <p className="font-display text-2xl font-semibold">
            {stats.pending} quotation{stats.pending === 1 ? "" : "s"} awaiting review
          </p>
          <p className="text-muted-foreground mt-1 text-sm">
            {stats.pending === 0
              ? "You're all caught up."
              : `${formatAED(stats.pendingValueFils)} waiting for your decision.`}
          </p>
        </div>
        <Link
          href="/manager/quotations"
          className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-full px-6")}
        >
          Review quotations
        </Link>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Pending" value={String(stats.pending)} icon={Hourglass} tone="gold" />
        <StatCard label="Approved" value={String(stats.approved)} icon={BadgeCheck} />
        <StatCard label="Rejected" value={String(stats.rejected)} icon={XCircle} tone="red" />
        <StatCard
          label="Ready for sales order"
          value={String(stats.readyForOrder)}
          hint="Approved and accepted by the customer"
          icon={Handshake}
          tone="lime"
        />
      </div>

      <QuickLink
        href="/manager/orders"
        title="Sales orders"
        description={
          stats.ordersPending === 0
            ? "No sales orders are waiting for approval"
            : `${stats.ordersPending} sales order${stats.ordersPending === 1 ? "" : "s"} awaiting your approval`
        }
        icon={PackageCheck}
      />
      <QuickLink
        href="/manager/payments"
        title="Payments"
        description={
          payments.pending === 0
            ? "No payments are waiting for verification"
            : `${payments.pending} payment${payments.pending === 1 ? "" : "s"} awaiting your verification`
        }
        icon={Wallet}
      />
    </>
  );
}

export default function ManagerPage() {
  return (
    <PortalOverview
      role="manager"
      summary="Review submitted quotations and approve or reject them with a clear comment."
    >
      <Suspense fallback={<div className="bg-muted h-32 animate-pulse rounded-2xl" />}>
        <ManagerStats />
      </Suspense>
      <div className="grid gap-4 md:grid-cols-2">
        <QuickLink
          href="/manager/quotations"
          title="All quotations"
          description="Pending and decided"
          icon={ClipboardList}
        />
      </div>
    </PortalOverview>
  );
}
