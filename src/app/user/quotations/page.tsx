import { Pagination } from "@/components/ui/pagination";
import { parsePage, type SearchParams } from "@/lib/pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { QuotationsTable } from "@/features/quotations/components/quotations-table";
import { listMyQuotations } from "@/features/quotations/queries";

export const metadata: Metadata = { title: "Quotations | Silal Sales-to-Cash" };

async function QuotationsList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const { items, info } = await listMyQuotations(parsePage(query.page));
  return (
    <>
      <QuotationsTable quotations={items} />
      <Pagination info={info} pathname="/user/quotations" searchParams={query} label="Quotations" />
    </>
  );
}

export default function UserQuotationsPage(props: PageProps<"/user/quotations">) {
  return (
    <>
      <PageHeader
        title="My quotations"
        description="Quotations you have created. Each is valid for 5 days from its issue date."
        action={
          <Link href="/user/quotations/new" className={buttonVariants()}>
            New quotation
          </Link>
        }
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading quotations…</p>}>
        <QuotationsList searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
