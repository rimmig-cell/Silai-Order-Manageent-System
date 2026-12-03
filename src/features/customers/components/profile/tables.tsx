import { Plus } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Pill } from "@/components/ui/pill";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Panel } from "@/features/customers/components/profile/panels";
import {
  dealStage,
  type ActivityEntry,
  type CustomerOrder,
  type Deal,
} from "@/features/customers/insights";
import { OrderStatusPill } from "@/features/orders/components/order-status-pill";
import { PAYMENT_STATUS_LABELS } from "@/features/payments/constants";
import { formatDate } from "@/lib/date";
import { formatAED } from "@/lib/money";

export function DealsPanel({
  customerId,
  deals,
  today,
  footer,
}: {
  /** Page links under the table. */
  footer?: React.ReactNode;
  customerId: string;
  deals: Deal[];
  today: string;
}) {
  return (
    <Panel
      id="deals"
      title="Deals"
      aside={
        <Link
          href={`/user/quotations/new?customerId=${customerId}`}
          className={buttonVariants({ size: "lg" })}
        >
          <Plus aria-hidden /> New deal
        </Link>
      }
    >
      {deals.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          You have not prepared a quotation for this customer yet.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Deal</TableHead>
              <TableHead scope="col">Stage</TableHead>
              <TableHead scope="col" className="text-right">
                Value (AED)
              </TableHead>
              <TableHead scope="col">Closed</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {deals.map((deal) => {
              const stage = dealStage(deal, today);
              const [first, ...others] = deal.products;
              return (
                <TableRow key={deal.id}>
                  <TableCell>
                    <Link
                      href={`/user/quotations/${deal.id}`}
                      className="text-primary font-semibold underline-offset-4 hover:underline"
                    >
                      {deal.number}
                    </Link>
                    <span className="text-muted-foreground block text-sm">
                      {first}
                      {others.length > 0 ? ` +${others.length} more` : ""}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Pill tone={stage.tone}>{stage.label}</Pill>
                  </TableCell>
                  <TableCell className="text-right">
                    {formatAED(deal.totalFils).replace(/^AED\s*/, "")}
                  </TableCell>
                  <TableCell>{stage.closedDate ? formatDate(stage.closedDate) : "open"}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
      {footer}
    </Panel>
  );
}

export function OrdersPanel({
  orders,
  footer,
}: {
  orders: CustomerOrder[];
  footer?: React.ReactNode;
}) {
  return (
    <Panel id="orders" title="Orders and payments">
      {orders.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          Orders appear here once this customer accepts a quotation.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Order</TableHead>
              <TableHead scope="col">Quotation</TableHead>
              <TableHead scope="col">Created</TableHead>
              <TableHead scope="col" className="text-right">
                Total (incl. VAT)
              </TableHead>
              <TableHead scope="col">Order status</TableHead>
              <TableHead scope="col">Payment</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id}>
                <TableCell className="font-mono text-xs">{order.number}</TableCell>
                <TableCell className="font-mono text-xs">{order.quotationNumber}</TableCell>
                <TableCell>{formatDate(order.createdDate)}</TableCell>
                <TableCell className="text-right">{formatAED(order.totalFils)}</TableCell>
                <TableCell>
                  <OrderStatusPill status={order.status} />
                </TableCell>
                <TableCell>
                  {order.paymentStatus ? PAYMENT_STATUS_LABELS[order.paymentStatus] : "—"}
                  {order.paidDate ? (
                    <span className="text-muted-foreground block text-xs">
                      {formatDate(order.paidDate)}
                    </span>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {footer}
    </Panel>
  );
}

export function ActivityPanel({ entries }: { entries: ActivityEntry[] }) {
  return (
    <Panel id="activity" title="Activity">
      {entries.length === 0 ? (
        <p className="text-muted-foreground text-sm">Nothing has happened yet.</p>
      ) : (
        <ol className="border-border ml-1.5 grid gap-5 border-l-2 pl-5">
          {entries.map((entry) => (
            <li key={entry.key} className="relative">
              <span
                aria-hidden
                className="bg-primary absolute top-1.5 -left-[1.65rem] size-2.5 rounded-full"
              />
              <p className="text-sm font-medium">{entry.title}</p>
              <p className="text-muted-foreground text-xs">{formatDate(entry.date)}</p>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
