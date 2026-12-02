import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { ReviewTable } from "@/features/quotations/components/review-table";
import { listQuotationsForReview } from "@/features/quotations/queries";

export const metadata: Metadata = { title: "Quotations | Silal Sales-to-Cash" };

async function ReviewLists() {
  const quotations = await listQuotationsForReview();
  const pending = quotations.filter((quotation) => quotation.status === "submitted");
  const decided = quotations.filter((quotation) => quotation.status !== "submitted");

  return (
    <div className="grid gap-10">
      <section aria-labelledby="pending-heading">
        <h2 id="pending-heading" className="mb-3 text-lg font-semibold">
          Awaiting review ({pending.length})
        </h2>
        <ReviewTable quotations={pending} empty="Nothing is waiting for review." />
      </section>
      <section aria-labelledby="decided-heading">
        <h2 id="decided-heading" className="mb-3 text-lg font-semibold">
          Decided ({decided.length})
        </h2>
        <ReviewTable quotations={decided} empty="No decisions yet." />
      </section>
    </div>
  );
}

export default function ManagerQuotationsPage() {
  return (
    <>
      <PageHeader
        title="Quotations for review"
        description="Quotations submitted by the sales team. Drafts are not shown."
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading quotations…</p>}>
        <ReviewLists />
      </Suspense>
    </>
  );
}
