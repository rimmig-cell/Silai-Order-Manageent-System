import { Download } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PAYMENT_METHOD_LABELS } from "@/features/payments/constants";
import { PaymentStatusPill } from "@/features/payments/components/payment-status-pill";
import type { PaymentListItem } from "@/features/payments/types";
import { formatDateTime } from "@/lib/date";
import { formatAED } from "@/lib/money";

/** Payment attempts for one order, with a receipt download once a payment is verified. */
export function OrderPayments({ payments }: { payments: PaymentListItem[] }) {
  if (payments.length === 0) {
    return (
      <EmptyState title="No payments yet" description="Payments for this order will appear here." />
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Payment</TableHead>
          <TableHead scope="col">Method</TableHead>
          <TableHead scope="col">Submitted</TableHead>
          <TableHead scope="col" className="text-right">
            Amount
          </TableHead>
          <TableHead scope="col">Status</TableHead>
          <TableHead scope="col">Receipt</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {payments.map((payment) => (
          <TableRow key={payment.id}>
            <TableCell className="font-mono text-xs">{payment.number}</TableCell>
            <TableCell>{PAYMENT_METHOD_LABELS[payment.method]}</TableCell>
            <TableCell>{formatDateTime(payment.submittedAt)}</TableCell>
            <TableCell className="text-right">{formatAED(payment.amountFils)}</TableCell>
            <TableCell>
              <div className="grid gap-1">
                <PaymentStatusPill status={payment.status} />
                {payment.note && (payment.status === "rejected" || payment.status === "failed") ? (
                  <span className="text-muted-foreground max-w-xs text-xs whitespace-normal">
                    {payment.note}
                  </span>
                ) : null}
              </div>
            </TableCell>
            <TableCell>
              {payment.receiptNumber ? (
                <a
                  href={`/api/payments/${payment.id}/receipt`}
                  className="text-primary inline-flex items-center gap-1.5 font-mono text-xs underline-offset-4 hover:underline"
                >
                  <Download className="size-3.5" aria-hidden />
                  {payment.receiptNumber}
                </a>
              ) : (
                "—"
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
