import { Pagination, type PagingContext } from "@/components/ui/pagination";
import { paginate, parsePage } from "@/lib/pagination";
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
import type { OrderDetail } from "@/features/orders/types";
import { formatDateTime } from "@/lib/date";
import { formatAED } from "@/lib/money";
import { LOW_MARGIN_BPS, VAT_PERCENT, formatMargin } from "@/lib/pricing";

/**
 * A sales order: header, items, totals and (for the Manager only) cost and gross margin.
 * Cost and margin are only rendered when the loader returned them.
 */
export function OrderSummary({ order, paging }: { order: OrderDetail; paging?: PagingContext }) {
  // Totals always cover every line; only the table is paged.
  const lines = paging
    ? paginate(order.items, parsePage(paging.searchParams.items))
    : paginate(order.items, 1, Math.max(1, order.items.length));
  const showCost = order.costTotalFils !== null && order.grossMarginBps !== null;

  return (
    <div className="bg-card shadow-soft grid gap-6 rounded-3xl border p-6 sm:p-8">
      <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">Sales order</dt>
          <dd className="flex items-center gap-2 font-medium">
            <span className="font-mono">{order.number}</span>
            <OrderStatusPill status={order.status} />
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Customer</dt>
          <dd className="font-medium">
            {order.customerName}{" "}
            <span className="text-muted-foreground font-mono text-xs">{order.customerCode}</span>
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">From quotation</dt>
          <dd className="font-mono">{order.quotationNumber}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Created</dt>
          <dd>{formatDateTime(order.createdAt)} (UAE time)</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Delivery method</dt>
          <dd>{order.deliveryMethodName}</dd>
        </div>
        {order.decidedAt ? (
          <div>
            <dt className="text-muted-foreground">Decided</dt>
            <dd>
              {formatDateTime(order.decidedAt)}
              {order.decidedByName ? ` by ${order.decidedByName}` : ""}
            </dd>
          </div>
        ) : null}
        {order.decisionComment ? (
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground">Decision comment</dt>
            <dd className="whitespace-pre-wrap">{order.decisionComment}</dd>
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
              {showCost ? (
                <TableHead scope="col" className="text-right">
                  Unit cost
                </TableHead>
              ) : null}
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
                {showCost ? (
                  <TableCell className="text-right">
                    {item.unitCostFils === null ? "—" : formatAED(item.unitCostFils)}
                  </TableCell>
                ) : null}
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

      <div className="grid gap-6 sm:grid-cols-2">
        {showCost ? (
          <section
            aria-labelledby="margin-heading"
            className="bg-muted/40 grid content-start gap-1 rounded-2xl border p-4 text-sm"
          >
            <h2 id="margin-heading" className="mb-1 flex items-center gap-2 font-semibold">
              Gross margin (goods)
              {(order.grossMarginBps ?? 0) < LOW_MARGIN_BPS ? (
                <Pill tone="red">Low margin</Pill>
              ) : null}
            </h2>
            <div className="flex justify-between">
              <span>Goods subtotal</span>
              <span>{formatAED(order.subtotalFils)}</span>
            </div>
            <div className="flex justify-between">
              <span>Product cost</span>
              <span>{formatAED(order.costTotalFils ?? 0)}</span>
            </div>
            <div className="flex justify-between border-t pt-2 text-base font-semibold">
              <span>Margin</span>
              <span>
                {formatAED(order.grossMarginFils ?? 0)} · {formatMargin(order.grossMarginBps ?? 0)}
              </span>
            </div>
            <p className="text-muted-foreground mt-1 text-xs">
              Delivery charge and VAT are excluded. Cost is the product cost price when the order
              was created.
            </p>
          </section>
        ) : (
          <span />
        )}

        <dl className="ml-auto grid w-full max-w-xs gap-1 self-start text-sm">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatAED(order.subtotalFils)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Delivery charge</dt>
            <dd>{formatAED(order.deliveryChargeFils)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>VAT ({VAT_PERCENT}%)</dt>
            <dd>{formatAED(order.vatFils)}</dd>
          </div>
          <div className="flex justify-between border-t pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd>{formatAED(order.totalFils)}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
