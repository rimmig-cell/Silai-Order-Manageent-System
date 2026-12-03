import type { SearchParams } from "@/lib/pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { StaffChat } from "@/features/messages/components/staff-chat";
import { getThreadForUser } from "@/features/messages/queries";
import { deleteDraftAction, submitQuotationAction } from "@/features/quotations/actions";
import { Commercials, DealBanner, DealNotes } from "@/features/quotations/components/deal-details";
import { DealHeader } from "@/features/quotations/components/deal-header";
import { DealPath } from "@/features/quotations/components/deal-path";
import { getMyDealContext } from "@/features/quotations/deal-queries";
import { buildDealPath } from "@/features/quotations/path";
import { getMyQuotation, getMyQuotationProgress } from "@/features/quotations/queries";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = { title: "Quotation | Silal Sales-to-Cash" };

async function QuotationView({
  params,
  searchParams,
}: {
  params: Promise<{ quotationId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ quotationId }, query] = await Promise.all([params, searchParams]);
  const user = await requireRole("user");
  const [quotation, progress, context] = await Promise.all([
    getMyQuotation(quotationId),
    getMyQuotationProgress(quotationId),
    getMyDealContext(quotationId),
  ]);
  if (!quotation || !progress || !context) notFound();

  const messages = await getThreadForUser(context.customerId);
  const isDraft = quotation.status === "draft";

  return (
    <div className="grid gap-4">
      <DealHeader quotation={quotation} context={context} progress={progress} />
      <DealPath
        steps={buildDealPath(progress, context.times)}
        paid={progress.outcome === "completed"}
      />

      {quotation.isExpired ? (
        <p role="alert" className="text-destructive rounded-md border p-3 text-sm">
          This quotation has expired (valid for 5 days from the issue date).
          {isDraft ? " It can no longer be submitted. Create a new quotation instead." : ""}
        </p>
      ) : null}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
          <DealBanner quotation={quotation} context={context} progress={progress} />
          {isDraft ? (
            <div className="flex flex-wrap gap-3">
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
          <Commercials
            quotation={quotation}
            paging={{ pathname: `/user/quotations/${quotation.id}`, searchParams: query }}
          />
          <DealNotes quotation={quotation} />
        </div>
        <StaffChat
          key={context.customerId}
          variant="panel"
          customerId={context.customerId}
          customerName={quotation.customerName}
          customerCode={quotation.customerCode}
          myName={user.fullName}
          initialMessages={messages}
        />
      </div>
    </div>
  );
}

export default function QuotationPage(props: PageProps<"/user/quotations/[quotationId]">) {
  return (
    <>
      <Link
        href="/user/quotations"
        className="text-muted-foreground hover:text-primary mb-4 inline-block text-sm"
      >
        ← All quotations
      </Link>
      <Suspense
        fallback={<div className="bg-muted h-96 animate-pulse rounded-2xl" role="status" />}
      >
        <QuotationView params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
