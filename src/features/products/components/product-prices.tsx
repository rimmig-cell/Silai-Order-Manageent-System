import { Pagination, type PagingContext } from "@/components/ui/pagination";
import { paginate, parsePage } from "@/lib/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { Pill, type PillTone } from "@/components/ui/pill";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  percentChange,
  PRICE_TYPE_LABELS,
  PRICE_TYPES,
  priceMovement,
  type PriceHistoryEntry,
  type PriceMovement,
  type PriceType,
} from "@/features/products/prices";
import { formatDateTime } from "@/lib/date";
import { formatAED } from "@/lib/money";

const MOVEMENTS: Record<PriceMovement, { label: string; tone: PillTone }> = {
  set: { label: "First recorded", tone: "slate" },
  increased: { label: "Increased", tone: "orange" },
  reduced: { label: "Reduced", tone: "green" },
  removed: { label: "Removed", tone: "red" },
};

const money = (fils: number | null) => (fils === null ? "—" : formatAED(fils));

/**
 * A product's prices (its child records): what each one is now, what it was before, and every
 * change. Pass only the prices and history the viewer is allowed to see.
 */
export function ProductPrices({
  current,
  history,
  paging,
}: {
  paging?: PagingContext;
  current: Partial<Record<PriceType, number | null>>;
  /** Newest first. */
  history: PriceHistoryEntry[];
}) {
  const prices = PRICE_TYPES.flatMap((type) => {
    const fils = current[type];
    if (fils === null || fils === undefined) return [];
    const latest = history.find((entry) => entry.priceType === type);
    return { type, fils, latest };
  });

  // The cards above use the whole history; only the table is paged.
  const changes = paging
    ? paginate(history, parsePage(paging.searchParams.history))
    : paginate(history, 1, Math.max(1, history.length));

  return (
    <div className="grid gap-8">
      <section aria-labelledby="current-prices-heading">
        <h2 id="current-prices-heading" className="text-navy mb-3 text-base font-semibold">
          Current prices
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {prices.map(({ type, fils, latest }) => (
            <li key={type} className="bg-card shadow-soft rounded-2xl border p-5">
              <p className="text-muted-foreground text-sm">{PRICE_TYPE_LABELS[type]}</p>
              <p className="text-navy mt-1 text-2xl font-semibold">{formatAED(fils)}</p>
              <p className="text-muted-foreground mt-2 text-sm">
                {latest && latest.oldFils !== null ? (
                  <>
                    Old price: <span className="line-through">{formatAED(latest.oldFils)}</span>
                    {percentChange(latest) ? ` (${percentChange(latest)})` : ""}
                  </>
                ) : (
                  "No earlier price recorded"
                )}
              </p>
              {latest ? (
                <p className="text-muted-foreground text-xs">
                  Since {formatDateTime(latest.changedAt)}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="price-history-heading">
        <h2 id="price-history-heading" className="text-navy mb-3 text-base font-semibold">
          Price history
        </h2>
        {history.length === 0 ? (
          <EmptyState title="No price history yet" description="Price changes will appear here." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Changed on (UAE time)</TableHead>
                <TableHead scope="col">Price</TableHead>
                <TableHead scope="col" className="text-right">
                  Old price
                </TableHead>
                <TableHead scope="col" className="text-right">
                  New price
                </TableHead>
                <TableHead scope="col">Change</TableHead>
                <TableHead scope="col">Changed by</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {changes.items.map((entry) => {
                const movement = MOVEMENTS[priceMovement(entry)];
                const percent = percentChange(entry);
                return (
                  <TableRow key={entry.id}>
                    <TableCell>{formatDateTime(entry.changedAt)}</TableCell>
                    <TableCell className="font-medium">
                      {PRICE_TYPE_LABELS[entry.priceType]}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-right">
                      {money(entry.oldFils)}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {money(entry.newFils)}
                    </TableCell>
                    <TableCell>
                      <Pill tone={movement.tone}>
                        {movement.label}
                        {percent ? ` ${percent}` : ""}
                      </Pill>
                    </TableCell>
                    <TableCell>{entry.changedByName}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
        {paging ? (
          <Pagination {...paging} info={changes.info} param="history" label="Price history" />
        ) : null}
      </section>
    </div>
  );
}
