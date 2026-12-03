import { Pagination } from "@/components/ui/pagination";
import { parsePage, type SearchParams } from "@/lib/pagination";
import { CircleCheck, CircleDot, CircleX, LoaderCircle, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { LeadsTable } from "@/features/leads/components/leads-table";
import type { LeadStatus } from "@/features/leads/constants";
import { countMyLeadsByStatus, listMyLeads } from "@/features/leads/queries";

export const metadata: Metadata = { title: "Leads | Silal Sales-to-Cash" };

async function Leads({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const [{ items, info }, counts] = await Promise.all([
    listMyLeads(parsePage(query.page)),
    countMyLeadsByStatus(),
  ]);
  const count = (status: LeadStatus) => String(counts[status] ?? 0);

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
      <div>
        <LeadsTable leads={items} />
        <Pagination info={info} pathname="/user/leads" searchParams={query} label="Leads" />
      </div>
    </div>
  );
}

export default function UserLeadsPage(props: PageProps<"/user/leads">) {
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
        <Leads searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
