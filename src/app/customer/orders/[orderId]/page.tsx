import { Pagination } from "@/components/ui/pagination";
import { paginate, parsePage } from "@/lib/pagination";
import type { SearchParams } from "@/lib/pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { getCustomerOrder } from "@/features/orders/customer-queries";
import { OrderHistory } from "@/features/orders/components/order-history";
import { OrderSummary } from "@/features/orders/components/order-summary";
import { OrderPayments } from "@/features/payments/components/order-payments";
import { PaymentPanel } from "@/features/payments/components/payment-panel";
import { listPaymentsForCustomerOrder } from "@/features/payments/queries";

export const metadata: Metadata = { title: "Order | Silal Sales-to-Cash" };

async function CustomerOrder({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ orderId }, query] = await Promise.all([params, searchParams]);
  const order = await getCustomerOrder(orderId);
  if (!order) notFound();
  const payments = await listPaymentsForCustomerOrder(order.id);

  const paging = { pathname: `/customer/orders/${order.id}`, searchParams: query };
  const attempts = paginate(payments, parsePage(query.payments));

  return (
    <div className="grid gap-6">
      <PageHeader
        title={`Order ${order.number}`}
        action={
          <Link href="/customer/orders" className={buttonVariants({ variant: "outline" })}>
            Back to my orders
          </Link>
        }
      />
      <PaymentPanel order={order} payments={payments} />
      <OrderSummary order={order} paging={paging} />
      {payments.length > 0 ? (
        <section aria-labelledby="payments-heading">
          <h2 id="payments-heading" className="font-display mb-3 text-xl font-semibold">
            Payments
          </h2>
          <OrderPayments payments={attempts.items} />
          <Pagination {...paging} info={attempts.info} param="payments" label="Payments" />
        </section>
      ) : null}
      <OrderHistory events={order.events} />
    </div>
  );
}

export default function CustomerOrderPage(props: PageProps<"/customer/orders/[orderId]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
      <CustomerOrder params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
