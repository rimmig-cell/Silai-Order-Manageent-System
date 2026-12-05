import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { listDealsForAdmin } from "@/features/quotations/admin-queries";
import { AdminDealsTable } from "@/features/quotations/components/admin-deals-table";
import { parsePage, type SearchParams } from "@/lib/pagination";

export const metadata: Metadata = { title: "Deals | Silal Sales-to-Cash" };

async function Deals({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const { items, info } = await listDealsForAdmin(parsePage(query.page));
  return (
    <>
      <AdminDealsTable deals={items} />
      <Pagination info={info} pathname="/admin/deals" searchParams={query} label="Deals" />
    </>
  );
}

export default function AdminDealsPage(props: PageProps<"/admin/deals">) {
  return (
    <>
      <PageHeader
        title="All deals"
        description="Every deal from every sales user, drafts included. Click a deal number for the full record."
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading deals…</p>}>
        <Deals searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
