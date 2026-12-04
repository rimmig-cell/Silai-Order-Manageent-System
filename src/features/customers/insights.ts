// Pure calculations behind the User portal's customer profile. Money is integer fils and dates are
// "YYYY-MM-DD" in UAE time. No cost or margin is ever part of this.

import type { PillTone } from "@/components/ui/pill";
import type { OrderStatus } from "@/features/orders/constants";
import type { PaymentStatus } from "@/features/payments/constants";
import type { CustomerResponse, QuotationStatus } from "@/features/quotations/constants";

/** One of the user's quotations for this customer. */
export type Deal = {
  id: string;
  number: string;
  status: QuotationStatus;
  response: CustomerResponse | null;
  totalFils: number;
  validUntil: string;
  createdDate: string;
  submittedDate: string | null;
  decidedDate: string | null;
  respondedDate: string | null;
  orderStatus: OrderStatus | null;
  products: string[];
};

export type CustomerOrder = {
  id: string;
  number: string;
  quotationNumber: string;
  status: OrderStatus;
  totalFils: number;
  createdDate: string;
  decidedDate: string | null;
  paymentStatus: PaymentStatus | null;
  paidDate: string | null;
};

export type ProductValue = { name: string; netFils: number };

export type DealStage = {
  kind: "open" | "won" | "lost" | "expired";
  label: string;
  tone: PillTone;
  closedDate: string | null;
};

export function dealStage(deal: Deal, today: string): DealStage {
  const closed = (
    kind: DealStage["kind"],
    label: string,
    tone: PillTone,
    closedDate: string | null,
  ): DealStage => ({ kind, label, tone, closedDate });

  if (deal.orderStatus === "rejected") {
    return closed("lost", "Lost · order rejected", "red", deal.respondedDate);
  }
  if (deal.response === "accepted") return closed("won", "Won", "green", deal.respondedDate);
  if (deal.response === "rejected") {
    return closed("lost", "Lost · declined", "red", deal.respondedDate);
  }
  if (deal.status === "rejected") return closed("lost", "Lost · rejected", "red", deal.decidedDate);
  if (deal.validUntil < today) return closed("expired", "Expired", "orange", deal.validUntil);
  if (deal.status === "draft") return closed("open", "Deal setup · draft", "slate", null);
  if (deal.status === "submitted") {
    return closed("open", "Deal setup · pending approval", "gold", null);
  }
  return closed("open", "Awaiting customer", "lime", null);
}

const DAY_MS = 86_400_000;
const daysBetween = (from: string, to: string) =>
  Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS));

const total = <T extends { totalFils: number }>(rows: T[]) =>
  rows.reduce((sum, row) => sum + row.totalFils, 0);

export function customerSummary(deals: Deal[], orders: CustomerOrder[], today: string) {
  const stages = deals.map((deal) => ({ deal, stage: dealStage(deal, today) }));
  const ofKind = (kind: DealStage["kind"]) =>
    stages.filter(({ stage }) => stage.kind === kind).map(({ deal }) => deal);
  const won = ofKind("won").length;
  const lost = ofKind("lost").length;
  const open = ofKind("open");
  const paid = orders.filter((order) => order.status === "paid");
  const unpaid = orders.filter((order) => order.status === "approved");
  const payDays = paid.flatMap((order) =>
    order.decidedDate && order.paidDate ? [daysBetween(order.decidedDate, order.paidDate)] : [],
  );

  return {
    lifetimeFils: total(paid),
    paidCount: paid.length,
    won,
    lost,
    winRatePercent: won + lost > 0 ? Math.round((won * 100) / (won + lost)) : null,
    pipelineFils: total(open),
    openCount: open.length,
    outstandingFils: total(unpaid),
    unpaidCount: unpaid.length,
    avgDaysToPay:
      payDays.length > 0
        ? Math.round((payDays.reduce((sum, days) => sum + days, 0) / payDays.length) * 10) / 10
        : null,
    lastOrderDate:
      orders
        .map((order) => order.createdDate)
        .sort()
        .at(-1) ?? null,
  };
}

const quarterIndex = (isoDate: string) =>
  Number(isoDate.slice(0, 4)) * 4 + Math.floor((Number(isoDate.slice(5, 7)) - 1) / 3);

/** Paid order value (incl. VAT) by calendar quarter of payment, oldest first, ending this quarter. */
export function spendByQuarter(orders: CustomerOrder[], today: string, count = 5) {
  const last = quarterIndex(today);
  return Array.from({ length: count }, (_, offset) => {
    const index = last - count + 1 + offset;
    return {
      label: `Q${(index % 4) + 1} ${String(Math.floor(index / 4)).slice(2)}`,
      fils: total(
        orders.filter(
          (order) =>
            order.status === "paid" && order.paidDate && quarterIndex(order.paidDate) === index,
        ),
      ),
      current: index === last,
    };
  });
}

/** Share of net value per product, largest first; anything past `limit` is grouped as "Other". */
export function productMix(values: ProductValue[], limit = 5) {
  const sorted = [...values].sort((a, b) => b.netFils - a.netFils);
  const sum = sorted.reduce((value, row) => value + row.netFils, 0);
  if (sum === 0) return [];
  const rest = sorted.slice(limit).reduce((value, row) => value + row.netFils, 0);
  const rows = sorted.slice(0, limit);
  if (rest > 0) rows.push({ name: "Other", netFils: rest });
  return rows.map((row) => ({ ...row, percent: Math.round((row.netFils * 1000) / sum) / 10 }));
}

const STAGE_KINDS = [
  ["open", "Open"],
  ["won", "Won"],
  ["lost", "Lost"],
  ["expired", "Expired"],
] as const;

/** How many deals, and how much value, are open, won, lost or expired. */
export function dealsByStage(deals: Deal[], today: string) {
  return STAGE_KINDS.map(([kind, label]) => {
    const matching = deals.filter((deal) => dealStage(deal, today).kind === kind);
    return { kind, label, count: matching.length, fils: total(matching) };
  });
}

export type ActivityEntry = { key: string; date: string; title: string };

/** Everything that happened, newest first (within a day, later steps come first). */
export function customerActivity(deals: Deal[], orders: CustomerOrder[]): ActivityEntry[] {
  const entries: (ActivityEntry & { rank: number })[] = [];
  const add = (key: string, rank: number, date: string | null, title: string) => {
    if (date) entries.push({ key, rank, date, title });
  };

  for (const deal of deals) {
    add(`${deal.id}-created`, 0, deal.createdDate, `Deal ${deal.number} prepared`);
    add(`${deal.id}-submitted`, 1, deal.submittedDate, `${deal.number} submitted for approval`);
    add(
      `${deal.id}-decided`,
      2,
      deal.decidedDate,
      `${deal.number} ${deal.status === "rejected" ? "rejected" : "approved"} by manager`,
    );
    if (deal.response) {
      add(`${deal.id}-response`, 3, deal.respondedDate, `Customer ${deal.response} ${deal.number}`);
    }
  }
  for (const order of orders) {
    add(`${order.id}-created`, 4, order.createdDate, `Sales order ${order.number} created`);
    add(
      `${order.id}-decided`,
      5,
      order.decidedDate,
      `Sales order ${order.number} ${order.status === "rejected" ? "rejected" : "approved"}`,
    );
    add(`${order.id}-paid`, 6, order.paidDate, `Payment confirmed for ${order.number}`);
  }

  return entries
    .sort((a, b) => b.date.localeCompare(a.date) || b.rank - a.rank)
    .map(({ key, date, title }) => ({ key, date, title }));
}
