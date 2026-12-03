import {
  BadgeCheck,
  FilePenLine,
  FilePlus2,
  Hourglass,
  Package,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PortalOverview } from "@/components/layout/portal-overview";
import { QuickLink } from "@/components/layout/quick-link";
import { buttonVariants } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { getUserStats } from "@/features/dashboard/queries";
import { formatAED } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "User | Silal Sales-to-Cash" };

async function UserStats() {
  const stats = await getUserStats();
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Drafts"
        value={String(stats.drafts)}
        hint="Not yet submitted"
        icon={FilePenLine}
        tone="slate"
      />
      <StatCard
        label="Awaiting approval"
        value={String(stats.submitted)}
        hint="With a manager"
        icon={Hourglass}
        tone="gold"
      />
      <StatCard
        label="Approved"
        value={String(stats.approved)}
        hint={`${stats.rejected} rejected`}
        icon={BadgeCheck}
      />
      <StatCard
        label="Approved value"
        value={formatAED(stats.approvedValueFils)}
        hint="Incl. VAT"
        icon={Wallet}
        tone="lime"
      />
    </div>
  );
}

export default function UserPage() {
  return (
    <PortalOverview
      role="user"
      summary="Create accurate quotations for your customers and send them for manager approval."
    >
      <div className="flex flex-wrap gap-3">
        <Link
          href="/user/quotations/new"
          className={cn(
            buttonVariants({ size: "lg" }),
            "shadow-soft h-12 w-fit rounded-full px-7 text-base",
          )}
        >
          <FilePlus2 className="size-5" aria-hidden /> New quotation
        </Link>
        <Link
          href="/user/leads/new"
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "h-12 w-fit rounded-full px-7 text-base",
          )}
        >
          <UserPlus className="size-5" aria-hidden /> New lead
        </Link>
      </div>

      <Suspense fallback={<div className="bg-muted h-32 animate-pulse rounded-2xl" />}>
        <UserStats />
      </Suspense>

      <section aria-labelledby="explore-heading">
        <h2 id="explore-heading" className="font-display mb-4 text-2xl font-semibold">
          Explore
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <QuickLink
            href="/user/products"
            title="Products"
            description="Seeds and seedlings with prices"
            icon={Package}
          />
          <QuickLink
            href="/user/customers"
            title="Customers"
            description="Active farmers and customers"
            icon={Users}
          />
          <QuickLink
            href="/user/quotations"
            title="My quotations"
            description="Track status and decisions"
            icon={FilePenLine}
          />
        </div>
      </section>
    </PortalOverview>
  );
}
