import { CalendarClock, CreditCard, Landmark, ScrollText, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { getCustomerOrder } from "@/features/orders/customer-queries";
import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_HELP,
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
} from "@/features/payments/constants";
import { listPaymentsForCustomerOrder } from "@/features/payments/queries";
import { formatAED } from "@/lib/money";

export const metadata: Metadata = { title: "Pay | Silal Sales-to-Cash" };

const ICON: Record<PaymentMethod, LucideIcon> = {
  card: CreditCard,
  bank_transfer: Landmark,
  cheque: ScrollText,
  pdc: CalendarClock,
};

async function ChooseMethod({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const order = await getCustomerOrder(orderId);
  if (!order) notFound();
  const payments = await listPaymentsForCustomerOrder(order.id);
  const live = payments.some((p) => p.status === "pending_verification" || p.status === "verified");
  // Only an approved order with no payment in progress can be paid.
  if (order.status !== "approved" || live) redirect(`/customer/orders/${order.id}`);

  return (
    <>
      <PageHeader
        title={`Pay order ${order.number}`}
        description={`Amount due: ${formatAED(order.totalFils)} (incl. VAT). Choose how you would like to pay.`}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {PAYMENT_METHODS.map((method) => {
          const Icon = ICON[method];
          return (
            <Link
              key={method}
              href={`/customer/orders/${order.id}/pay/${method}`}
              className="group bg-card hover:border-primary/40 shadow-soft flex items-start gap-4 rounded-2xl border p-5 transition-all hover:-translate-y-0.5"
            >
              <span className="bg-secondary text-secondary-foreground group-hover:bg-primary group-hover:text-primary-foreground flex size-12 shrink-0 items-center justify-center rounded-xl transition-colors">
                <Icon className="size-6" aria-hidden />
              </span>
              <span>
                <span className="block font-semibold">{PAYMENT_METHOD_LABELS[method]}</span>
                <span className="text-muted-foreground mt-1 block text-sm">
                  {PAYMENT_METHOD_HELP[method]}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
      <p className="mt-6">
        <Link
          href={`/customer/orders/${order.id}`}
          className="text-muted-foreground hover:text-primary text-sm"
        >
          ← Back to the order
        </Link>
      </p>
    </>
  );
}

export default function PayPage(props: PageProps<"/customer/orders/[orderId]/pay">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
      <ChooseMethod params={props.params} />
    </Suspense>
  );
}
