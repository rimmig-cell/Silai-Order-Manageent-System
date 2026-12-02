import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { getCustomerOrder } from "@/features/orders/customer-queries";
import { CheckoutCard } from "@/features/payments/components/checkout-card";
import { OfflinePaymentForm } from "@/features/payments/components/offline-payment-form";
import { PAYMENT_METHOD_LABELS } from "@/features/payments/constants";
import { listPaymentsForCustomerOrder } from "@/features/payments/queries";
import { methodParamSchema } from "@/features/payments/schemas";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = { title: "Pay | Silal Sales-to-Cash" };

async function PayWith({ params }: { params: Promise<{ orderId: string; method: string }> }) {
  const { orderId, method: rawMethod } = await params;
  const method = methodParamSchema.safeParse(rawMethod);
  if (!method.success) notFound();

  const user = await requireRole("customer");
  const order = await getCustomerOrder(orderId);
  if (!order) notFound();
  const payments = await listPaymentsForCustomerOrder(order.id);
  const live = payments.some((p) => p.status === "pending_verification" || p.status === "verified");
  if (order.status !== "approved" || live) redirect(`/customer/orders/${order.id}`);

  return (
    <>
      <PageHeader
        title={`${PAYMENT_METHOD_LABELS[method.data]}`}
        description={`Order ${order.number}`}
        action={
          <Link
            href={`/customer/orders/${order.id}/pay`}
            className="text-muted-foreground hover:text-primary text-sm"
          >
            ← Change payment method
          </Link>
        }
      />
      {method.data === "card" ? (
        <CheckoutCard
          orderId={order.id}
          summary={{
            orderNumber: order.number,
            customerName: user.fullName,
            items: order.items.map((item) => ({
              name: item.name,
              quantity: item.quantity,
              lineTotalFils: item.lineTotalFils,
            })),
            subtotalFils: order.subtotalFils,
            deliveryChargeFils: order.deliveryChargeFils,
            vatFils: order.vatFils,
            totalFils: order.totalFils,
          }}
        />
      ) : (
        <OfflinePaymentForm
          orderId={order.id}
          orderNumber={order.number}
          method={method.data}
          totalFils={order.totalFils}
        />
      )}
    </>
  );
}

export default function PayMethodPage(props: PageProps<"/customer/orders/[orderId]/pay/[method]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
      <PayWith params={props.params} />
    </Suspense>
  );
}
