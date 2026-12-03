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

/** A customer's past sales orders for sales users: read-only, no cost or margin. */
export function CustomerOrderHistory({ orders }: { orders: OrderListItem[] }) {
  if (orders.length === 0) {
    return (
      <EmptyState
        title="No orders yet"
        description="Orders appear here once this customer accepts a quotation."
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
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.id}>
            <TableCell className="font-mono text-xs">{order.number}</TableCell>
            <TableCell className="font-mono text-xs">{order.quotationNumber}</TableCell>
            <TableCell>{formatDateTime(order.createdAt)}</TableCell>
            <TableCell className="text-right">{formatAED(order.totalFils)}</TableCell>
            <TableCell>
              <OrderStatusPill status={order.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
