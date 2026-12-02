import { BadgeCheck, Hourglass, XCircle } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { getCustomerStats } from "@/features/dashboard/queries";
import { CustomerQuotationsTable } from "@/features/quotations/components/customer-quotations-table";
import { listMyCustomerQuotations } from "@/features/quotations/queries";

export const metadata: Metadata = { title: "All quotations | Silal Sales-to-Cash" };

async function Stats() {
  const stats = await getCustomerStats();
  return (
    <div className="mb-8 grid gap-4 sm:grid-cols-3">
      <StatCard
        label="Awaiting your response"
        value={String(stats.awaiting)}
        icon={Hourglass}
        tone="gold"
      />
      <StatCard label="Accepted" value={String(stats.accepted)} icon={BadgeCheck} />
      <StatCard label="Rejected" value={String(stats.rejected)} icon={XCircle} tone="red" />
    </div>
  );
}

async function Quotations() {
  const quotations = await listMyCustomerQuotations();
  return <CustomerQuotationsTable quotations={quotations} />;
}

export default function CustomerQuotationsPage() {
  return (
    <>
      <PageHeader
        title="All quotations"
        description="Every quotation Silal has approved for you, with your response."
      />
      <Suspense fallback={<div className="bg-muted mb-8 h-28 animate-pulse rounded-2xl" />}>
        <Stats />
      </Suspense>
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading quotations…</p>}>
        <Quotations />
      </Suspense>
    </>
  );
}
