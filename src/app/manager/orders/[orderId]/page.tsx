import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { OrderDecisionForm } from "@/features/orders/components/order-decision-form";
import { OrderHistory } from "@/features/orders/components/order-history";
import { OrderSummary } from "@/features/orders/components/order-summary";
import { getOrderForReview } from "@/features/orders/queries";
import { OrderPayments } from "@/features/payments/components/order-payments";
import { listPaymentsForOrderAsManager } from "@/features/payments/queries";
import { LOW_MARGIN_BPS } from "@/lib/pricing";

export const metadata: Metadata = { title: "Review sales order | Silal Sales-to-Cash" };

async function ReviewOrder({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const order = await getOrderForReview(orderId);
  if (!order) notFound();
  const payments = await listPaymentsForOrderAsManager(order.id);

  return (
    <div className="grid gap-6">
      <PageHeader
        title={`Sales order ${order.number}`}
        action={
          <Link href="/manager/orders" className={buttonVariants({ variant: "outline" })}>
            Back to sales orders
          </Link>
        }
      />
      <OrderSummary order={order} />
      {order.status === "pending_approval" ? (
        <OrderDecisionForm
          orderId={order.id}
          lowMargin={(order.grossMarginBps ?? 0) < LOW_MARGIN_BPS}
        />
      ) : null}
      {payments.length > 0 ? (
        <section aria-labelledby="order-payments-heading">
          <h2 id="order-payments-heading" className="font-display mb-3 text-xl font-semibold">
            Payments
          </h2>
          <OrderPayments payments={payments} />
        </section>
      ) : null}
      <OrderHistory events={order.events} />
    </div>
  );
}

export default function ManagerOrderPage(props: PageProps<"/manager/orders/[orderId]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
      <ReviewOrder params={props.params} />
    </Suspense>
  );
}
