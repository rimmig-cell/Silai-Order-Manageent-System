import { ClipboardCheck, Package, Sprout, Truck, Users, Wallet } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { DbStatus } from "@/components/layout/db-status";
import { PortalOverview } from "@/components/layout/portal-overview";
import { QuickLink } from "@/components/layout/quick-link";
import { StatCard } from "@/components/ui/stat-card";
import { getAdminStats } from "@/features/dashboard/queries";
import { formatAED } from "@/lib/money";

export const metadata: Metadata = { title: "Admin | Silal Sales-to-Cash" };

async function AdminStats() {
  const stats = await getAdminStats();
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Active products"
        value={String(stats.products)}
        hint={`${stats.seedlings} seedlings, ${stats.products - stats.seedlings} seeds`}
        icon={Package}
      />
      <StatCard
        label="Active customers"
        value={String(stats.customers)}
        hint={`${stats.farmers} contracted farmers`}
        icon={Users}
        tone="lime"
      />
      <StatCard
        label="Quotations"
        value={String(stats.quotations)}
        hint="Submitted or decided"
        icon={ClipboardCheck}
        tone="gold"
      />
      <StatCard
        label="Approved value"
        value={formatAED(stats.approvedValueFils)}
        hint="Incl. VAT"
        icon={Wallet}
        tone="slate"
      />
    </div>
  );
}

export default function AdminPage() {
  return (
    <PortalOverview
      role="admin"
      summary="Keep the catalogue, pricing and customers accurate so every quotation starts right."
    >
      <Suspense fallback={<div className="bg-muted h-32 animate-pulse rounded-2xl" />}>
        <AdminStats />
      </Suspense>

      <section aria-labelledby="actions-heading">
        <h2 id="actions-heading" className="font-display mb-4 text-2xl font-semibold">
          Manage
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <QuickLink
            href="/admin/products"
            title="Products & pricing"
            description="Seeds, seedlings and prices"
            icon={Sprout}
          />
          <QuickLink
            href="/admin/customers"
            title="Customers"
            description="Farmers and cash customers"
            icon={Users}
          />
          <QuickLink
            href="/admin/delivery"
            title="Delivery"
            description="Charges per delivery method"
            icon={Truck}
          />
        </div>
      </section>

      <Suspense fallback={null}>
        <DbStatus />
      </Suspense>
    </PortalOverview>
  );
}
