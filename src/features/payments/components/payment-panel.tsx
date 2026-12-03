import { CheckCircle2, Clock3, CreditCard, Download, XCircle } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import type { OrderDetail } from "@/features/orders/types";
import type { PaymentListItem } from "@/features/payments/types";
import { formatAED } from "@/lib/money";
import { cn } from "@/lib/utils";

/** What the customer can do about paying this order, based on its status and payments. */
export function PaymentPanel({
  order,
  payments,
}: {
  order: OrderDetail;
  payments: PaymentListItem[];
}) {
  const verified = payments.find((payment) => payment.status === "verified");
  const pending = payments.find((payment) => payment.status === "pending_verification");

  let icon = Clock3;
  let tone = "border-amber-500/40 bg-amber-50";
  let title = "";
  let body = "";
  let action: React.ReactNode = null;

  if (order.status === "paid" && verified) {
    icon = CheckCircle2;
    tone = "border-emerald-600/40 bg-emerald-50";
    title = "Paid in full";
    body = `Your payment of ${formatAED(verified.amountFils)} was verified. Thank you!`;
    action = verified.receiptNumber ? (
      <a
        href={`/api/payments/${verified.id}/receipt`}
        className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-full px-6")}
      >
        <Download className="size-4" aria-hidden /> Download receipt {verified.receiptNumber}
      </a>
    ) : null;
  } else if (order.status === "pending_approval") {
    title = "Waiting for approval";
    body =
      "Our manager is reviewing this order. You will be able to pay as soon as it is approved.";
  } else if (order.status === "rejected") {
    icon = XCircle;
    tone = "border-destructive/40 bg-destructive/5";
    title = "This order was not approved";
    body = "No payment is needed. Please contact your Silal sales representative.";
  } else if (order.status === "approved" && pending) {
    title = "Payment submitted";
    body = `Your ${pending.number} is waiting for our team to verify it. We will update this page as soon as it is done.`;
  } else if (order.status === "approved") {
    icon = CreditCard;
    tone = "border-blue-700/30 bg-blue-50";
    title = `Ready to pay ${formatAED(order.totalFils)}`;
    body = "Your order is approved. Pay by card (simulated demo), bank transfer, cheque or PDC.";
    action = (
      <Link
        href={`/customer/orders/${order.id}/pay`}
        className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-full px-6")}
      >
        Pay now
      </Link>
    );
  }

  const Icon = icon;
  return (
    <section
      aria-labelledby="payment-heading"
      className={cn(
        "flex flex-wrap items-center justify-between gap-4 rounded-3xl border p-6",
        tone,
      )}
    >
      <div className="flex items-start gap-4">
        <Icon className="mt-0.5 size-6 shrink-0" aria-hidden />
        <div>
          <h2 id="payment-heading" className="font-display text-xl font-semibold">
            {title}
          </h2>
          <p className="mt-1 max-w-xl text-sm">{body}</p>
        </div>
      </div>
      {action}
    </section>
  );
}
