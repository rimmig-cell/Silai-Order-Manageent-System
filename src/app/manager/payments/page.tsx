import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { PaymentsReviewTable } from "@/features/payments/components/payments-review-table";
import { listPaymentsForReview } from "@/features/payments/queries";

export const metadata: Metadata = { title: "Payments | Silal Sales-to-Cash" };

async function PaymentLists() {
  const payments = await listPaymentsForReview();
  const pending = payments.filter((payment) => payment.status === "pending_verification");
  const history = payments.filter((payment) => payment.status !== "pending_verification");

  return (
    <div className="grid gap-10">
      <section aria-labelledby="pending-payments-heading">
        <h2 id="pending-payments-heading" className="mb-3 text-lg font-semibold">
          Awaiting verification ({pending.length})
        </h2>
        <PaymentsReviewTable payments={pending} empty="No payments are waiting for verification." />
      </section>
      <section aria-labelledby="payment-history-heading">
        <h2 id="payment-history-heading" className="mb-3 text-lg font-semibold">
          History ({history.length})
        </h2>
        <PaymentsReviewTable payments={history} empty="No payments yet." />
      </section>
    </div>
  );
}

export default function ManagerPaymentsPage() {
  return (
    <>
      <PageHeader
        title="Payments"
        description="Customers pay from the payment link in their chat. Bank transfers, cheques and PDCs need your verification; simulated card payments are confirmed by the demo gateway."
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading payments…</p>}>
        <PaymentLists />
      </Suspense>
    </>
  );
}
