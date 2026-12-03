import { Pagination } from "@/components/ui/pagination";
import { parsePage, type SearchParams } from "@/lib/pagination";
import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { PaymentsReviewTable } from "@/features/payments/components/payments-review-table";
import { listPaymentsForReview } from "@/features/payments/queries";

export const metadata: Metadata = { title: "Payments | Silal Sales-to-Cash" };

async function PaymentLists({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const [pending, history] = await Promise.all([
    listPaymentsForReview("pending", parsePage(query.pending)),
    listPaymentsForReview("history", parsePage(query.history)),
  ]);

  return (
    <div className="grid gap-10">
      <section aria-labelledby="pending-payments-heading">
        <h2 id="pending-payments-heading" className="mb-3 text-lg font-semibold">
          Awaiting verification ({pending.info.total})
        </h2>
        <PaymentsReviewTable
          payments={pending.items}
          empty="No payments are waiting for verification."
        />
        <Pagination
          info={pending.info}
          pathname="/manager/payments"
          searchParams={query}
          param="pending"
          label="Payments awaiting verification"
        />
      </section>
      <section aria-labelledby="payment-history-heading">
        <h2 id="payment-history-heading" className="mb-3 text-lg font-semibold">
          History ({history.info.total})
        </h2>
        <PaymentsReviewTable payments={history.items} empty="No payments yet." />
        <Pagination
          info={history.info}
          pathname="/manager/payments"
          searchParams={query}
          param="history"
          label="Payment history"
        />
      </section>
    </div>
  );
}

export default function ManagerPaymentsPage(props: PageProps<"/manager/payments">) {
  return (
    <>
      <PageHeader
        title="Payments"
        description="Customers pay from the payment link in their chat. Bank transfers, cheques and PDCs need your verification; simulated card payments are confirmed by the demo gateway."
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading payments…</p>}>
        <PaymentLists searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
