import type { SearchParams } from "@/lib/pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { QuotationSummary } from "@/features/quotations/components/quotation-summary";
import { ResponseForm } from "@/features/quotations/components/response-form";
import { getMyCustomerQuotation } from "@/features/quotations/queries";
import { todayInDubai } from "@/lib/date";

export const metadata: Metadata = { title: "Quotation | Silal Sales-to-Cash" };

async function CustomerQuotation({
  params,
  searchParams,
}: {
  params: Promise<{ quotationId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ quotationId }, query] = await Promise.all([params, searchParams]);
  const quotation = await getMyCustomerQuotation(quotationId);
  if (!quotation) notFound();

  const awaiting = quotation.customerResponse === null;
  // Approved quotations don't carry the generic "expired" flag, so check the validity date.
  const expired = awaiting && quotation.validUntil < todayInDubai();

  return (
    <>
      <PageHeader
        title={`Quotation ${quotation.number}`}
        action={
          <Link href="/customer" className={buttonVariants({ variant: "outline" })}>
            Back to my quotations
          </Link>
        }
      />
      <QuotationSummary
        quotation={quotation}
        viewer="customer"
        paging={{ pathname: `/customer/quotations/${quotation.id}`, searchParams: query }}
      />
      {awaiting ? (
        <div className="mt-6">
          <ResponseForm quotationId={quotation.id} isExpired={expired} />
        </div>
      ) : null}
    </>
  );
}

export default function CustomerQuotationPage(
  props: PageProps<"/customer/quotations/[quotationId]">,
) {
  return (
    <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
      <CustomerQuotation params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
