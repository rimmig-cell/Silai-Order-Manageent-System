import type { SearchParams } from "@/lib/pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { StaffChat } from "@/features/messages/components/staff-chat";
import { getThreadForUser } from "@/features/messages/queries";
import { submitQuotationAction } from "@/features/quotations/actions";
import { quotationSuggestions } from "@/features/quotations/chat-suggestions";
import { Commercials, DealBanner, DealNotes } from "@/features/quotations/components/deal-details";
import { DealHeader } from "@/features/quotations/components/deal-header";
import { DealHistory } from "@/features/quotations/components/deal-history";
import { DealPath } from "@/features/quotations/components/deal-path";
import { getMyDealContext, getMyDealFacts } from "@/features/quotations/deal-queries";
import { buildDealHistory } from "@/features/quotations/history";
import { buildDealPath } from "@/features/quotations/path";
import { getMyQuotation, getMyQuotationProgress } from "@/features/quotations/queries";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = { title: "Deal | Silal Sales-to-Cash" };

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

  const [messages, facts] = await Promise.all([
    getThreadForUser(context.customerId),
    getMyDealFacts(quotationId, context.times),
  ]);
  if (!facts) notFound();
  const isDraft = quotation.status === "draft";

  return (
    <div data-wide className="@container grid gap-3">
      <DealHeader quotation={quotation} context={context} progress={progress} />
      <DealPath steps={buildDealPath(progress, context.times)} />

      {quotation.isExpired ? (
        <p role="alert" className="text-destructive rounded-md border p-3 text-sm">
          This deal has expired (valid for 5 days from the issue date).
          {isDraft ? " It can no longer be submitted. Create a new deal instead." : ""}
        </p>
      ) : null}

      <DealBanner
        quotation={quotation}
        context={context}
        progress={progress}
        action={
          isDraft && !quotation.isExpired ? (
            <form action={submitQuotationAction}>
              <input type="hidden" name="id" value={quotation.id} />
              <Button type="submit">Submit for approval</Button>
            </form>
          ) : null
        }
      />

      {/* Two matching rows: the cards side by side are always the same size. */}
      <div className="grid gap-3 @3xl:grid-cols-2">
        <div className="grid min-w-0 [&>*]:h-full">
          <DealNotes quotation={quotation} />
        </div>
        <div className="grid min-w-0 [&>*]:h-full">
          <Commercials
            quotation={quotation}
            paging={{ pathname: `/user/quotations/${quotation.id}`, searchParams: query }}
          />
        </div>
        <div className="grid min-w-0 [&>*]:h-full">
          <DealHistory history={buildDealHistory(facts)} />
        </div>
        <div className="relative min-h-[34rem] min-w-0">
          <StaffChat
            key={context.customerId}
            variant="fill"
            customerId={context.customerId}
            customerName={quotation.customerName}
            customerCode={quotation.customerCode}
            myName={user.fullName}
            initialMessages={messages}
            suggestions={quotationSuggestions(progress, quotation.number, quotation.validUntil)}
          />
        </div>
      </div>
    </div>
  );
}

export default function QuotationPage(props: PageProps<"/user/quotations/[quotationId]">) {
  return (
    <>
      <Link
        href="/user/quotations"
        className="text-muted-foreground hover:text-primary mb-2 inline-block text-sm"
      >
        ← All deals
      </Link>
      <Suspense
        fallback={<div className="bg-muted h-96 animate-pulse rounded-2xl" role="status" />}
      >
        <QuotationView params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
