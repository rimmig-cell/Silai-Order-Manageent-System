import { Pagination, type PagingContext } from "@/components/ui/pagination";
import { paginate, parsePage } from "@/lib/pagination";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ORDER_STATUS_LABELS, ORDER_STATUSES, type OrderStatus } from "@/features/orders/constants";
import { QuotationStatusBadge } from "@/features/quotations/components/quotation-status-badge";
import type { QuotationDetail } from "@/features/quotations/types";
import { formatDate, formatDateTime } from "@/lib/date";
import { formatAED } from "@/lib/money";
import { VAT_PERCENT } from "@/lib/pricing";

function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

/** Read-only view of a quotation, shared by the User, Manager and Customer portals. */
export function QuotationSummary({
  quotation,
  viewer = "staff",
  orderHrefBase,
  paging,
}: {
  paging?: PagingContext;
  quotation: QuotationDetail;
  viewer?: "staff" | "customer";
  /** When set, the sales order number links to `${orderHrefBase}/<order id>`. */
  orderHrefBase?: "/manager/orders";
}) {
  // Totals always cover every line; only the table is paged.
  const lines = paging
    ? paginate(quotation.items, parsePage(paging.searchParams.items))
    : paginate(quotation.items, 1, Math.max(1, quotation.items.length));
  const decided = quotation.status === "approved" || quotation.status === "rejected";

  return (
    <div className="bg-card shadow-soft grid gap-6 rounded-3xl border p-6 sm:p-8">
      {decided ? (
        <section
          aria-labelledby="decision-heading"
          className={
            quotation.status === "approved"
              ? "rounded-lg border border-green-600/40 bg-green-50 p-4 text-sm dark:bg-green-950/30"
              : "border-destructive/40 bg-destructive/5 rounded-lg border p-4 text-sm"
          }
        >
          <h2 id="decision-heading" className="font-semibold">
            {quotation.status === "approved" ? "Approved" : "Rejected"}
            {quotation.decidedByName ? ` by ${quotation.decidedByName}` : ""}
            {quotation.decidedDate ? ` on ${formatDate(quotation.decidedDate)}` : ""}
          </h2>
          {quotation.decisionComment ? (
            <p className="mt-1 whitespace-pre-wrap">{quotation.decisionComment}</p>
          ) : null}
        </section>
      ) : null}

      {quotation.customerResponse ? (
        <section
          aria-labelledby="customer-response-heading"
          className={
            quotation.customerResponse === "accepted"
              ? "rounded-lg border border-blue-700/30 bg-blue-50 p-4 text-sm"
              : "border-destructive/40 bg-destructive/5 rounded-lg border p-4 text-sm"
          }
        >
          <h2 id="customer-response-heading" className="font-semibold">
            {quotation.customerResponse === "accepted" ? "Accepted" : "Rejected"} by{" "}
            {quotation.customerRespondedName}
            {quotation.customerRespondedAt
              ? ` on ${formatDateTime(quotation.customerRespondedAt)} (UAE time)`
              : ""}
          </h2>
          {quotation.customerComment ? (
            <p className="mt-1 whitespace-pre-wrap">{quotation.customerComment}</p>
          ) : null}
          {quotation.salesOrderEligible ? (
            <p className="mt-2 inline-flex items-center gap-1.5 font-medium text-blue-900">
              <CheckCircle2 className="size-4" aria-hidden /> Eligible for sales order creation
            </p>
          ) : null}
        </section>
      ) : quotation.status === "approved" && viewer === "staff" ? (
        <p role="note" className="rounded-lg border border-amber-500/40 bg-amber-50 p-4 text-sm">
          Approved. Waiting for the customer to accept or reject this quotation.
        </p>
      ) : null}
      {viewer === "staff" && quotation.salesOrder ? (
        <p role="note" className="bg-muted/40 rounded-lg border p-4 text-sm">
          Sales order{" "}
          {orderHrefBase ? (
            <Link
              href={`${orderHrefBase}/${quotation.salesOrder.id}`}
              className="text-primary font-mono font-medium underline-offset-4 hover:underline"
            >
              {quotation.salesOrder.number}
            </Link>
          ) : (
            <span className="font-mono font-medium">{quotation.salesOrder.number}</span>
          )}{" "}
          was created when the customer accepted. Status:{" "}
          <span className="font-medium">
            {isOrderStatus(quotation.salesOrder.status)
              ? ORDER_STATUS_LABELS[quotation.salesOrder.status]
              : quotation.salesOrder.status}
          </span>
          .
        </p>
      ) : null}

      <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">Quotation</dt>
          <dd className="flex items-center gap-2 font-medium">
            <span className="font-mono">{quotation.number}</span>
            <QuotationStatusBadge
              status={quotation.status}
              isExpired={quotation.isExpired}
              customerResponse={quotation.customerResponse}
              viewer={viewer}
            />
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Customer</dt>
          <dd className="font-medium">
            {quotation.customerName}{" "}
            <span className="text-muted-foreground font-mono text-xs">
              {quotation.customerCode}
            </span>
          </dd>
          <dd className="text-muted-foreground">
            {quotation.customerPhone} · {quotation.customerEmirate}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Issued</dt>
          <dd>{formatDate(quotation.issueDate)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Valid until (5-day validity)</dt>
          <dd className={quotation.isExpired ? "text-destructive font-medium" : undefined}>
            {formatDate(quotation.validUntil)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Delivery method</dt>
          <dd>{quotation.deliveryMethodName}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Prepared by</dt>
          <dd>{quotation.createdByName}</dd>
        </div>
        {quotation.notes ? (
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground">Notes</dt>
            <dd className="whitespace-pre-wrap">{quotation.notes}</dd>
          </div>
        ) : null}
      </dl>

      <div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Product</TableHead>
              <TableHead scope="col">Unit</TableHead>
              <TableHead scope="col" className="text-right">
                Qty
              </TableHead>
              <TableHead scope="col" className="text-right">
                Unit price
              </TableHead>
              <TableHead scope="col" className="text-right">
                Line total
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <span className="font-medium">{item.name}</span>{" "}
                  <span className="text-muted-foreground font-mono text-xs">{item.sku}</span>
                </TableCell>
                <TableCell>{item.unit}</TableCell>
                <TableCell className="text-right">{item.quantity}</TableCell>
                <TableCell className="text-right">{formatAED(item.unitPriceFils)}</TableCell>
                <TableCell className="text-right">{formatAED(item.lineTotalFils)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {paging ? (
          <Pagination
            {...paging}
            info={lines.info}
            param="items"
            label="Line items"
            hideWhenSingle
          />
        ) : null}
      </div>

      <dl className="ml-auto grid w-full max-w-xs gap-1 text-sm">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>{formatAED(quotation.subtotalFils)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Delivery charge</dt>
          <dd>{formatAED(quotation.deliveryChargeFils)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>VAT ({VAT_PERCENT}%)</dt>
          <dd>{formatAED(quotation.vatFils)}</dd>
        </div>
        <div className="flex justify-between border-t pt-2 text-base font-semibold">
          <dt>Total</dt>
          <dd>{formatAED(quotation.totalFils)}</dd>
        </div>
      </dl>
    </div>
  );
}
