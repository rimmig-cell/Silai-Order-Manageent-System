import Link from "next/link";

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

export function PaymentsReviewTable({
  payments,
  empty,
}: {
  payments: PaymentListItem[];
  empty: string;
}) {
  if (payments.length === 0) return <EmptyState title={empty} />;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Payment</TableHead>
          <TableHead scope="col">Order</TableHead>
          <TableHead scope="col">Customer</TableHead>
          <TableHead scope="col">Method</TableHead>
          <TableHead scope="col">Submitted</TableHead>
          <TableHead scope="col" className="text-right">
            Amount
          </TableHead>
          <TableHead scope="col">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {payments.map((payment) => (
          <TableRow key={payment.id}>
            <TableCell className="font-mono text-xs">
              <Link
                href={`/manager/payments/${payment.id}`}
                className="text-primary underline-offset-4 hover:underline"
              >
                {payment.number}
              </Link>
            </TableCell>
            <TableCell className="font-mono text-xs">{payment.orderNumber}</TableCell>
            <TableCell className="font-medium">{payment.customerName}</TableCell>
            <TableCell>{PAYMENT_METHOD_LABELS[payment.method]}</TableCell>
            <TableCell>{formatDateTime(payment.submittedAt)}</TableCell>
            <TableCell className="text-right">{formatAED(payment.amountFils)}</TableCell>
            <TableCell>
              <PaymentStatusPill status={payment.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
