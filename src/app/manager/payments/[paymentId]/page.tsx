import type { SearchParams } from "@/lib/pagination";
import { Download, FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { OrderHistory } from "@/features/orders/components/order-history";
import { OrderSummary } from "@/features/orders/components/order-summary";
import { getOrderForReview } from "@/features/orders/queries";
import { PaymentReviewForm } from "@/features/payments/components/payment-review-form";
import { PaymentStatusPill } from "@/features/payments/components/payment-status-pill";
import { PAYMENT_METHOD_LABELS } from "@/features/payments/constants";
import { getPaymentForReview } from "@/features/payments/queries";
import { formatDate, formatDateTime } from "@/lib/date";
import { formatAED } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Payment | Silal Sales-to-Cash" };

async function ReviewPayment({
  params,
  searchParams,
}: {
  params: Promise<{ paymentId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ paymentId }, query] = await Promise.all([params, searchParams]);
  const payment = await getPaymentForReview(paymentId);
  if (!payment) notFound();
  const order = await getOrderForReview(payment.orderId);

  return (
    <div className="grid gap-6">
      <PageHeader
        title={`Payment ${payment.number}`}
        action={
          <Link href="/manager/payments" className={buttonVariants({ variant: "outline" })}>
            Back to payments
          </Link>
        }
      />

      <section
        aria-labelledby="payment-details-heading"
        className="bg-card shadow-soft grid gap-5 rounded-3xl border p-6 sm:p-8"
      >
        <h2 id="payment-details-heading" className="sr-only">
          Payment details
        </h2>
        <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Status</dt>
            <dd>
              <PaymentStatusPill status={payment.status} />
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Amount</dt>
            <dd className="text-lg font-semibold">{formatAED(payment.amountFils)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Customer</dt>
            <dd className="font-medium">{payment.customerName}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Sales order</dt>
            <dd className="font-mono">{payment.orderNumber}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Method</dt>
            <dd>{PAYMENT_METHOD_LABELS[payment.method]}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Submitted</dt>
            <dd>
              {formatDateTime(payment.submittedAt)} by {payment.submittedByName}
            </dd>
          </div>
          {payment.reference ? (
            <div>
              <dt className="text-muted-foreground">Reference</dt>
              <dd className="font-mono">{payment.reference}</dd>
            </div>
          ) : null}
          {payment.chequeDate ? (
            <div>
              <dt className="text-muted-foreground">
                {payment.method === "pdc" ? "PDC date" : "Cheque date"}
              </dt>
              <dd>{formatDate(payment.chequeDate)}</dd>
            </div>
          ) : null}
          {payment.verifiedAt ? (
            <div>
              <dt className="text-muted-foreground">Reviewed</dt>
              <dd>
                {formatDateTime(payment.verifiedAt)}
                {payment.verifiedByName
                  ? ` by ${payment.verifiedByName}`
                  : " by the simulated gateway"}
              </dd>
            </div>
          ) : null}
          {payment.note ? (
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">Note</dt>
              <dd className="whitespace-pre-wrap">{payment.note}</dd>
            </div>
          ) : null}
        </dl>

        {payment.simulated ? (
          <p role="note" className="rounded-lg border border-amber-500/40 bg-amber-50 p-3 text-sm">
            Simulated demo card payment. No real card was used and no card data exists anywhere in
            the system.
          </p>
        ) : null}

        <div>
          <h3 className="mb-2 text-sm font-semibold">Evidence</h3>
          {payment.evidence.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {payment.simulated
                ? "No evidence is needed for a simulated card payment."
                : "No files uploaded."}
            </p>
          ) : (
            <ul className="grid gap-2">
              {payment.evidence.map((file) => (
                <li key={file.id}>
                  <a
                    href={`/api/payments/${payment.id}/evidence/${file.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:bg-secondary inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium"
                  >
                    <FileText className="size-4" aria-hidden />
                    {file.filename}
                    <span className="text-muted-foreground text-xs font-normal">
                      ({Math.max(1, Math.round(file.sizeBytes / 1024))} KB)
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        {payment.receiptNumber ? (
          <a
            href={`/api/payments/${payment.id}/receipt`}
            className={cn(buttonVariants(), "w-fit rounded-full")}
          >
            <Download className="size-4" aria-hidden /> Download receipt {payment.receiptNumber}
          </a>
        ) : null}
      </section>

      {payment.status === "pending_verification" ? (
        <PaymentReviewForm paymentId={payment.id} />
      ) : null}

      {order ? (
        <>
          <OrderSummary
            order={order}
            paging={{ pathname: `/manager/payments/${payment.id}`, searchParams: query }}
          />
          <OrderHistory events={order.events} />
        </>
      ) : null}
    </div>
  );
}

export default function ManagerPaymentPage(props: PageProps<"/manager/payments/[paymentId]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
      <ReviewPayment params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
