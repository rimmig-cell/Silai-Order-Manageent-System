import { Pagination } from "@/components/ui/pagination";
import { parsePage, type SearchParams } from "@/lib/pagination";
import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { ReviewTable } from "@/features/quotations/components/review-table";
import { listQuotationsForReview } from "@/features/quotations/queries";

export const metadata: Metadata = { title: "Quotations | Silal Sales-to-Cash" };

async function ReviewLists({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const [pending, decided] = await Promise.all([
    listQuotationsForReview("pending", parsePage(query.pending)),
    listQuotationsForReview("decided", parsePage(query.decided)),
  ]);

  return (
    <div className="grid gap-10">
      <section aria-labelledby="pending-heading">
        <h2 id="pending-heading" className="mb-3 text-lg font-semibold">
          Awaiting review ({pending.info.total})
        </h2>
        <ReviewTable quotations={pending.items} empty="Nothing is waiting for review." />
        <Pagination
          info={pending.info}
          pathname="/manager/quotations"
          searchParams={query}
          param="pending"
          label="Quotations awaiting review"
        />
      </section>
      <section aria-labelledby="decided-heading">
        <h2 id="decided-heading" className="mb-3 text-lg font-semibold">
          Decided ({decided.info.total})
        </h2>
        <ReviewTable quotations={decided.items} empty="No decisions yet." />
        <Pagination
          info={decided.info}
          pathname="/manager/quotations"
          searchParams={query}
          param="decided"
          label="Decided quotations"
        />
      </section>
    </div>
  );
}

export default function ManagerQuotationsPage(props: PageProps<"/manager/quotations">) {
  return (
    <>
      <PageHeader
        title="Quotations for review"
        description="Quotations submitted by the sales team. Drafts are not shown."
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading quotations…</p>}>
        <ReviewLists searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
