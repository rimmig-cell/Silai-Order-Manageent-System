import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { getDealParties } from "@/features/quotations/admin-queries";
import { Commercials, DealBanner, DealNotes } from "@/features/quotations/components/deal-details";
import { DealHeader } from "@/features/quotations/components/deal-header";
import { DealHistory } from "@/features/quotations/components/deal-history";
import {
  CreatorCard,
  CustomerCard,
  ManagerCard,
} from "@/features/quotations/components/deal-parties";
import { DealPath } from "@/features/quotations/components/deal-path";
import { getDealContextForAdmin, getDealFactsForAdmin } from "@/features/quotations/deal-queries";
import { buildDealHistory } from "@/features/quotations/history";
import { buildDealPath } from "@/features/quotations/path";
import { getDealForAdmin, getDealProgressForAdmin } from "@/features/quotations/queries";
import type { SearchParams } from "@/lib/pagination";

export const metadata: Metadata = { title: "Deal | Silal Sales-to-Cash" };

async function Deal({
  params,
  searchParams,
}: {
  params: Promise<{ dealId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ dealId }, query] = await Promise.all([params, searchParams]);
  const [deal, progress, context, parties] = await Promise.all([
    getDealForAdmin(dealId),
    getDealProgressForAdmin(dealId),
    getDealContextForAdmin(dealId),
    getDealParties(dealId),
  ]);
  if (!deal || !progress || !context || !parties) notFound();
  const facts = await getDealFactsForAdmin(dealId, context.times);
  if (!facts) notFound();

  return (
    <div data-wide className="@container grid gap-3">
      <DealHeader quotation={deal} context={context} progress={progress} />
      <DealPath steps={buildDealPath(progress, context.times)} />
      <DealBanner
        quotation={deal}
        context={context}
        progress={progress}
        action={
          parties.receiptPaymentId ? (
            <a
              href={`/api/payments/${parties.receiptPaymentId}/receipt`}
              className={buttonVariants({ variant: "outline" }) + " text-foreground"}
            >
              <Download aria-hidden /> Receipt {context.receiptNumber}
            </a>
          ) : null
        }
      />

      <div className="grid gap-3 @3xl:grid-cols-2">
        <div className="grid min-w-0 content-start gap-3">
          <CreatorCard parties={parties} />
          <ManagerCard parties={parties} />
        </div>
        <div className="grid min-w-0 [&>*]:h-full">
          <CustomerCard customer={parties.customer} />
        </div>
        <div className="grid min-w-0 [&>*]:h-full">
          <DealNotes quotation={deal} />
        </div>
        <div className="grid min-w-0 [&>*]:h-full">
          <Commercials
            quotation={deal}
            paging={{ pathname: `/admin/deals/${deal.id}`, searchParams: query }}
          />
        </div>
        <div className="min-w-0 @3xl:col-span-2">
          <DealHistory history={buildDealHistory(facts)} />
        </div>
      </div>
    </div>
  );
}

export default function AdminDealPage(props: PageProps<"/admin/deals/[dealId]">) {
  return (
    <>
      <Link
        href="/admin/deals"
        className="text-muted-foreground hover:text-primary mb-2 inline-block text-sm"
      >
        ← All deals
      </Link>
      <Suspense
        fallback={<div className="bg-muted h-96 animate-pulse rounded-2xl" role="status" />}
      >
        <Deal params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
