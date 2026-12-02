import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";
import { Pill } from "@/components/ui/pill";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { OrderStatusPill } from "@/features/orders/components/order-status-pill";
import type { OrderListItem } from "@/features/orders/types";
import { formatDateTime } from "@/lib/date";
import { formatAED } from "@/lib/money";
import { LOW_MARGIN_BPS, formatMargin } from "@/lib/pricing";

/** Manager list of sales orders, with gross margin and a low-margin flag. */
export function ManagerOrdersTable({ orders, empty }: { orders: OrderListItem[]; empty: string }) {
  if (orders.length === 0) return <EmptyState title={empty} />;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Order</TableHead>
          <TableHead scope="col">Quotation</TableHead>
          <TableHead scope="col">Customer</TableHead>
          <TableHead scope="col">Created</TableHead>
          <TableHead scope="col" className="text-right">
            Total (incl. VAT)
          </TableHead>
          <TableHead scope="col" className="text-right">
            Gross margin
          </TableHead>
          <TableHead scope="col">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.id}>
            <TableCell className="font-mono text-xs">
              <Link
                href={`/manager/orders/${order.id}`}
                className="text-primary underline-offset-4 hover:underline"
              >
                {order.number}
              </Link>
            </TableCell>
            <TableCell className="font-mono text-xs">{order.quotationNumber}</TableCell>
            <TableCell className="font-medium">{order.customerName}</TableCell>
            <TableCell>{formatDateTime(order.createdAt)}</TableCell>
            <TableCell className="text-right">{formatAED(order.totalFils)}</TableCell>
            <TableCell className="text-right">
              {order.grossMarginBps === null ? (
                "—"
              ) : (
                <span className="inline-flex items-center justify-end gap-2">
                  {formatMargin(order.grossMarginBps)}
                  {order.grossMarginBps < LOW_MARGIN_BPS ? <Pill tone="red">Low</Pill> : null}
                </span>
              )}
            </TableCell>
            <TableCell>
              <OrderStatusPill status={order.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
