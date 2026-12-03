import { CircleCheck, CircleDot, CircleX, LoaderCircle, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { LeadsTable } from "@/features/leads/components/leads-table";
import type { LeadStatus } from "@/features/leads/constants";
import { listMyLeads } from "@/features/leads/queries";

export const metadata: Metadata = { title: "Leads | Silal Sales-to-Cash" };

async function Leads() {
  const leads = await listMyLeads();
  const count = (status: LeadStatus) => String(leads.filter((l) => l.status === status).length);

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="New" value={count("new")} icon={CircleDot} tone="lime" />
        <StatCard
          label="In progress"
          value={count("in_progress")}
          icon={LoaderCircle}
          tone="gold"
        />
        <StatCard label="Qualified" value={count("qualified")} icon={CircleCheck} />
        <StatCard label="Disqualified" value={count("disqualified")} icon={CircleX} tone="red" />
      </div>
      <LeadsTable leads={leads} />
    </div>
  );
}

export default function UserLeadsPage() {
  return (
    <>
      <PageHeader
        title="Leads"
        description="Prospective customers you are working on, from first contact to a decision."
        action={
          <Link href="/user/leads/new" className={buttonVariants({ size: "lg" })}>
            <UserPlus aria-hidden /> New lead
          </Link>
        }
      />
      <Suspense fallback={<div className="bg-muted h-40 animate-pulse rounded-2xl" />}>
        <Leads />
      </Suspense>
    </>
  );
}
