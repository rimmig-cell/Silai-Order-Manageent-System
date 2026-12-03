import type { SearchParams } from "@/lib/pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { DecisionForm } from "@/features/quotations/components/decision-form";
import { QuotationSummary } from "@/features/quotations/components/quotation-summary";
import { getQuotationForReview } from "@/features/quotations/queries";

export const metadata: Metadata = { title: "Review quotation | Silal Sales-to-Cash" };

async function ReviewQuotation({
  params,
  searchParams,
}: {
  params: Promise<{ quotationId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ quotationId }, query] = await Promise.all([params, searchParams]);
  const quotation = await getQuotationForReview(quotationId);
  if (!quotation) notFound();

  return (
    <>
      <PageHeader
        title={`Quotation ${quotation.number}`}
        action={
          <Link href="/manager/quotations" className={buttonVariants({ variant: "outline" })}>
            Back to quotations
          </Link>
        }
      />
      <QuotationSummary
        quotation={quotation}
        orderHrefBase="/manager/orders"
        paging={{ pathname: `/manager/quotations/${quotation.id}`, searchParams: query }}
      />
      {quotation.status === "submitted" ? (
        <div className="mt-6">
          <DecisionForm quotationId={quotation.id} isExpired={quotation.isExpired} />
        </div>
      ) : null}
    </>
  );
}

export default function ManagerQuotationPage(
  props: PageProps<"/manager/quotations/[quotationId]">,
) {
  return (
    <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
      <ReviewQuotation params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
