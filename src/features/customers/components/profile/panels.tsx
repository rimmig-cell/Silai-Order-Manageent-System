import { Download, FileText, Sprout } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Pill } from "@/components/ui/pill";
import type { customerSummary, productMix, spendByQuarter } from "@/features/customers/insights";
import type { Customer } from "@/features/customers/types";
import { formatDate } from "@/lib/date";
import { formatAED } from "@/lib/money";
import { cn } from "@/lib/utils";

export function Panel({
  id,
  title,
  aside,
  children,
}: {
  id: string;
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="bg-card shadow-soft min-w-0 rounded-2xl border p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id={`${id}-heading`} className="text-navy text-base font-semibold">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

export function KpiCards({ summary }: { summary: ReturnType<typeof customerSummary> }) {
  const cards = [
    {
      label: "Lifetime value (paid)",
      value: formatAED(summary.lifetimeFils),
      hint: plural(summary.paidCount, "paid order"),
    },
    {
      label: "Win rate",
      value: summary.winRatePercent === null ? "—" : `${summary.winRatePercent}%`,
      hint: `${summary.won} won · ${summary.lost} lost`,
    },
    {
      label: "Open pipeline",
      value: formatAED(summary.pipelineFils),
      hint: plural(summary.openCount, "open deal"),
    },
    {
      label: "Outstanding",
      value: formatAED(summary.outstandingFils),
      hint:
        summary.unpaidCount === 0
          ? "no unpaid orders"
          : plural(summary.unpaidCount, "unpaid order"),
    },
    {
      label: "Avg days to pay",
      value: summary.avgDaysToPay === null ? "—" : String(summary.avgDaysToPay),
      hint: "from order approval",
    },
    {
      label: "Last order",
      value: summary.lastOrderDate ? formatDate(summary.lastOrderDate) : "—",
      hint: summary.lastOrderDate ? "sales order raised" : "no orders yet",
    },
  ];

  return (
    <div className="@container">
      <dl className="grid grid-cols-2 gap-2 @md:grid-cols-3 @2xl:grid-cols-6">
        {cards.map((card) => (
          <div key={card.label} className="bg-card shadow-soft min-w-0 rounded-xl border p-3">
            <dt className="text-muted-foreground truncate text-xs" title={card.label}>
              {card.label}
            </dt>
            <dd className="mt-1 text-sm font-semibold tracking-tight @4xl:text-lg">{card.value}</dd>
            <dd className="text-primary mt-0.5 text-xs">{card.hint}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const wholeAed = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 0 });

export function SpendChart({ quarters }: { quarters: ReturnType<typeof spendByQuarter> }) {
  const max = Math.max(...quarters.map((quarter) => quarter.fils), 1);
  return (
    <Panel id="spend" title="Spend by quarter (AED, incl. VAT)">
      <ol className="flex items-end justify-around gap-3">
        {quarters.map((quarter) => (
          <li key={quarter.label} className="flex flex-1 flex-col items-center gap-2">
            <span className="text-muted-foreground text-sm">
              {wholeAed.format(quarter.fils / 100)}
            </span>
            <span aria-hidden className="flex h-36 w-full max-w-20 items-end">
              <span
                className={cn(
                  "w-full rounded-t-md bg-gradient-to-b",
                  quarter.current ? "from-navy to-ink" : "from-primary/70 to-primary",
                )}
                style={{ height: `${Math.max((quarter.fils / max) * 100, 2)}%` }}
              />
            </span>
            <span className="text-sm font-medium">{quarter.label}</span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

export function ProductMix({ rows }: { rows: ReturnType<typeof productMix> }) {
  return (
    <Panel id="mix" title="Product mix (net value)">
      {rows.length === 0 ? (
        <p className="text-muted-foreground text-sm">No ordered products yet.</p>
      ) : (
        <ul className="grid gap-3">
          {rows.map((row) => (
            <li
              key={row.name}
              className="grid grid-cols-[minmax(0,11rem)_1fr_3.5rem] items-center gap-3 text-sm"
            >
              <span className="truncate" title={row.name}>
                {row.name}
              </span>
              <span aria-hidden className="bg-muted h-2.5 overflow-hidden rounded-full">
                <span
                  className="bg-primary block h-full rounded-full"
                  style={{ width: `${row.percent}%` }}
                />
              </span>
              <span className="text-right">{row.percent.toFixed(1)}%</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function Farms({ customer }: { customer: Customer }) {
  const details = [
    customer.location,
    customer.emirate,
    customer.farmSizeHa ? `${customer.farmSizeHa} ha` : null,
    customer.crops,
  ].filter(Boolean);
  return (
    <Panel id="farms" title="Farm">
      {customer.farmName || customer.location ? (
        <div className="flex gap-3">
          <span
            aria-hidden
            className="bg-accent text-primary flex size-11 shrink-0 items-center justify-center rounded-lg"
          >
            <Sprout className="size-5" />
          </span>
          <div className="min-w-0 leading-snug">
            <p className="font-semibold">{customer.farmName ?? customer.name}</p>
            <p className="text-muted-foreground text-sm">{details.join(" · ")}</p>
          </div>
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">No farm details recorded.</p>
      )}
    </Panel>
  );
}

export function Documents({
  items,
}: {
  items: {
    id: string;
    number: string;
    date: string;
    /** Set once the quotation's payment has been verified. */
    receipt: { paymentId: string; number: string } | null;
  }[];
}) {
  return (
    <Panel id="documents" title="Documents">
      {items.length === 0 ? (
        <p className="text-muted-foreground text-sm">No deals yet.</p>
      ) : (
        <ul className="divide-y">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
              <FileText className="text-primary size-5" aria-hidden />
              <Link
                href={`/user/quotations/${item.id}`}
                className="text-primary font-medium underline-offset-4 hover:underline"
              >
                Deal {item.number}
              </Link>
              <span className="ml-auto flex flex-wrap items-center gap-3">
                {item.receipt ? (
                  <>
                    <Pill tone="green">Paid</Pill>
                    <a
                      href={`/api/payments/${item.receipt.paymentId}/receipt`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      <Download aria-hidden /> Receipt {item.receipt.number}
                    </a>
                  </>
                ) : null}
                <span className="text-muted-foreground text-sm">{formatDate(item.date)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-muted-foreground mt-3 text-xs">
        A receipt appears beside a deal once its payment is verified.
      </p>
    </Panel>
  );
}
