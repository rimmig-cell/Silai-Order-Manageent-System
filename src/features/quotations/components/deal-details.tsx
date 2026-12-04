import { Pagination, type PagingContext } from "@/components/ui/pagination";
import { paginate, parsePage } from "@/lib/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Panel } from "@/features/customers/components/profile/panels";
import type { DealContext } from "@/features/quotations/deal-queries";
import { duration, shortTime } from "@/features/quotations/path";
import type { QuotationProgress } from "@/features/quotations/stages";
import type { QuotationDetail } from "@/features/quotations/types";
import { formatDate, formatDateTime } from "@/lib/date";
import { formatAED } from "@/lib/money";
import { VAT_PERCENT } from "@/lib/pricing";
import { cn } from "@/lib/utils";

/** The headline: the result once paid, otherwise where the deal stands and what happens next. */
export function DealBanner({
  quotation,
  context,
  progress,
  action,
}: {
  quotation: QuotationDetail;
  context: DealContext;
  progress: QuotationProgress;
  /** What the user can do next, shown at the end of the strip. */
  action?: React.ReactNode;
}) {
  const { times, receiptNumber } = context;
  const here = progress.stages[progress.position - 1];
  const won = progress.outcome === "completed";
  const headline = won ? "Won" : (here?.statusText ?? "In progress");

  return (
    <section
      aria-label="Deal status"
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-2xl px-5 py-3.5 text-white",
        progress.outcome === "stopped"
          ? "bg-red-800"
          : "from-ink via-navy to-primary bg-gradient-to-br",
      )}
    >
      <div className="min-w-0">
        <p className="text-lg font-semibold tracking-tight">
          {headline} · {formatAED(quotation.totalFils)}
        </p>
        {won ? (
          <p className="text-sm">
            {quotation.salesOrder ? `Sales order ${quotation.salesOrder.number}` : "Sales order"}
            {receiptNumber ? ` · receipt ${receiptNumber}` : ""}
            {times.paidAt ? ` · paid ${shortTime(times.paidAt)}` : ""}
            {times.paidAt
              ? ` · ${times.leadCreatedAt ? "enquiry" : "deal"} to cash ${duration(times.leadCreatedAt ?? times.createdAt, times.paidAt)}`
              : ""}
          </p>
        ) : (
          <p className="text-sm">{progress.nextStep}</p>
        )}
      </div>
      {action}
    </section>
  );
}

export function Commercials({
  quotation,
  paging,
}: {
  quotation: QuotationDetail;
  paging?: PagingContext;
}) {
  // Totals always cover every line; only the table is paged.
  const lines = paging
    ? paginate(quotation.items, parsePage(paging.searchParams.items))
    : paginate(quotation.items, 1, Math.max(1, quotation.items.length));
  const totals = [
    ["Subtotal", quotation.subtotalFils],
    ["Delivery charge", quotation.deliveryChargeFils],
    [`VAT (${VAT_PERCENT}%)`, quotation.vatFils],
  ] as const;

  return (
    <Panel
      id="commercials"
      title="Commercials"
      aside={
        <p className="text-muted-foreground font-mono text-sm">
          {quotation.salesOrder ? `${quotation.salesOrder.number} (locked)` : quotation.number}
        </p>
      }
    >
      <Table className="[&_td]:px-2.5 [&_td]:py-2.5 [&_th]:px-2.5">
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Product</TableHead>
            <TableHead scope="col" className="text-right">
              Qty
            </TableHead>
            <TableHead scope="col" className="text-right">
              Unit price
            </TableHead>
            <TableHead scope="col" className="text-right">
              Net
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {lines.items.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="whitespace-normal">
                <span className="font-medium">{item.name}</span>
                <span className="text-muted-foreground block text-xs">
                  {item.sku} · {item.unit}
                </span>
              </TableCell>
              <TableCell className="text-right">{item.quantity}</TableCell>
              <TableCell className="text-right">{formatAED(item.unitPriceFils)}</TableCell>
              <TableCell className="text-right">{formatAED(item.lineTotalFils)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {paging ? (
        <Pagination {...paging} info={lines.info} param="items" label="Line items" hideWhenSingle />
      ) : null}
      <dl className="mt-4 ml-auto grid w-full max-w-xs gap-1 text-sm">
        {totals.map(([label, fils]) => (
          <div key={label} className="flex justify-between">
            <dt>{label}</dt>
            <dd>{formatAED(fils)}</dd>
          </div>
        ))}
        <div className="flex justify-between border-t pt-2 text-base font-semibold">
          <dt>Total</dt>
          <dd>{formatAED(quotation.totalFils)}</dd>
        </div>
      </dl>
    </Panel>
  );
}

export function DealNotes({ quotation }: { quotation: QuotationDetail }) {
  const rows: [string, string][] = [
    ["Issued", formatDate(quotation.issueDate)],
    ["Valid until (5-day validity)", formatDate(quotation.validUntil)],
    ["Customer", `${quotation.customerName} · ${quotation.customerCode}`],
    ["Phone", quotation.customerPhone],
  ];
  if (quotation.decidedDate) {
    const verb = quotation.status === "rejected" ? "Rejected" : "Approved";
    rows.push([
      "Manager decision",
      `${verb}${quotation.decidedByName ? ` by ${quotation.decidedByName}` : ""} on ${formatDate(quotation.decidedDate)}`,
    ]);
  }
  if (quotation.decisionComment) rows.push(["Manager comment", quotation.decisionComment]);
  if (quotation.customerResponse && quotation.customerRespondedAt) {
    rows.push([
      "Customer response",
      `${quotation.customerResponse === "accepted" ? "Accepted" : "Rejected"} by ${quotation.customerRespondedName} on ${formatDateTime(quotation.customerRespondedAt)}`,
    ]);
  }
  if (quotation.customerComment) rows.push(["Customer comment", quotation.customerComment]);
  if (quotation.notes) rows.push(["Notes", quotation.notes]);

  return (
    <Panel id="details" title="Deal details">
      <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="[overflow-wrap:anywhere] whitespace-pre-wrap">{value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}
