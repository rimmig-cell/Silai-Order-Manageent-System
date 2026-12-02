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
import { OrderStatusPill } from "@/features/orders/components/order-status-pill";
import type { OrderListItem } from "@/features/orders/types";
import { formatDateTime } from "@/lib/date";
import { formatAED } from "@/lib/money";

/** The customer's own sales orders. Approved orders can be paid. */
export function CustomerOrdersTable({ orders }: { orders: OrderListItem[] }) {
  if (orders.length === 0) {
    return (
      <EmptyState
        title="No orders yet"
        description="When you accept a quotation, your sales order appears here."
      />
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Order</TableHead>
          <TableHead scope="col">Quotation</TableHead>
          <TableHead scope="col">Created</TableHead>
          <TableHead scope="col" className="text-right">
            Total (incl. VAT)
          </TableHead>
          <TableHead scope="col">Status</TableHead>
          <TableHead scope="col">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.id}>
            <TableCell className="font-mono text-xs">
              <Link
                href={`/customer/orders/${order.id}`}
                className="text-primary underline-offset-4 hover:underline"
              >
                {order.number}
              </Link>
            </TableCell>
            <TableCell className="font-mono text-xs">{order.quotationNumber}</TableCell>
            <TableCell>{formatDateTime(order.createdAt)}</TableCell>
            <TableCell className="text-right">{formatAED(order.totalFils)}</TableCell>
            <TableCell>
              <OrderStatusPill status={order.status} />
            </TableCell>
            <TableCell className="text-right">
              {order.status === "approved" ? (
                <Link
                  href={`/customer/orders/${order.id}/pay`}
                  className="text-primary text-sm font-medium underline-offset-4 hover:underline"
                >
                  Pay now
                </Link>
              ) : null}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
