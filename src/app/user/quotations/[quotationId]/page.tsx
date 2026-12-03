import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { deleteDraftAction, submitQuotationAction } from "@/features/quotations/actions";
import { QuotationProgressTracker } from "@/features/quotations/components/quotation-progress";
import { QuotationSummary } from "@/features/quotations/components/quotation-summary";
import { getMyQuotation, getMyQuotationProgress } from "@/features/quotations/queries";

export const metadata: Metadata = { title: "Quotation | Silal Sales-to-Cash" };

async function QuotationView({ params }: { params: Promise<{ quotationId: string }> }) {
  const { quotationId } = await params;
  const [quotation, progress] = await Promise.all([
    getMyQuotation(quotationId),
    getMyQuotationProgress(quotationId),
  ]);
  if (!quotation) notFound();

  const isDraft = quotation.status === "draft";

  return (
    <>
      <PageHeader
        title={`Quotation ${quotation.number}`}
        action={
          <Link href="/user/quotations" className={buttonVariants({ variant: "outline" })}>
            Back to quotations
          </Link>
        }
      />

      {progress ? <QuotationProgressTracker progress={progress} /> : null}

      {quotation.isExpired ? (
        <p role="alert" className="text-destructive mb-4 rounded-md border p-3 text-sm">
          This quotation has expired (valid for 5 days from the issue date).
          {isDraft ? " It can no longer be submitted. Create a new quotation instead." : ""}
        </p>
      ) : null}

      <QuotationSummary quotation={quotation} />

      {isDraft ? (
        <div className="mt-6 flex flex-wrap gap-3">
          {!quotation.isExpired ? (
            <form action={submitQuotationAction}>
              <input type="hidden" name="id" value={quotation.id} />
              <Button type="submit">Submit for approval</Button>
            </form>
          ) : null}
          <form action={deleteDraftAction}>
            <input type="hidden" name="id" value={quotation.id} />
            <Button type="submit" variant="outline">
              Delete draft
            </Button>
          </form>
        </div>
      ) : null}
    </>
  );
}

export default function QuotationPage(props: PageProps<"/user/quotations/[quotationId]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
      <QuotationView params={props.params} />
    </Suspense>
  );
}
