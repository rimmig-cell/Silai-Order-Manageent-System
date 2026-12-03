// The deal path shown on a quotation: the sales journey as chevrons, then fulfilment after payment.
// Times are "YYYY-MM-DD HH:MM" strings in UAE time.

import type { QuotationProgress, StageState } from "@/features/quotations/stages";

export type DealTimes = {
  /** Set when this is the first quotation for a customer who started as a lead. */
  leadCreatedAt: string | null;
  leadQualifiedAt: string | null;
  createdAt: string;
  approvedAt: string | null;
  respondedAt: string | null;
  paidAt: string | null;
};

export type PathStep = {
  key: "new" | "qualified" | "quoting" | "review" | "order" | "won";
  title: string;
  state: StageState;
  /** The time the step was reached, or what is happening there. */
  detail: string;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-03 09:12" -> "03 Dec 09:12". */
export function shortTime(value: string): string {
  const [date = "", time = ""] = value.split(" ");
  const [, month = "", day = ""] = date.split("-");
  return `${day} ${MONTHS[Number(month) - 1] ?? ""} ${time}`.trim();
}

/** Elapsed time such as "45 m", "26 h 58 m" or "4 d 3 h". */
export function duration(from: string, to: string): string {
  const parse = (value: string) => Date.parse(`${value.replace(" ", "T")}:00Z`);
  const minutes = Math.max(0, Math.round((parse(to) - parse(from)) / 60_000));
  const hours = Math.floor(minutes / 60);
  if (hours === 0) return `${minutes} m`;
  if (hours < 72) return `${hours} h ${minutes % 60} m`;
  return `${Math.floor(hours / 24)} d ${hours % 24} h`;
}

export function buildDealPath(progress: QuotationProgress, times: DealTimes): PathStep[] {
  const won = progress.outcome === "completed";
  // Preparation and approval are "Quoting"; sales order and payment are "Order and payment".
  const here = progress.position <= 2 ? 2 : progress.position === 3 ? 3 : won ? 5 : 4;
  const current = progress.stages[progress.position - 1];

  const steps: { key: PathStep["key"]; title: string; reachedAt: string | null }[] = [
    { key: "new", title: "New", reachedAt: times.leadCreatedAt },
    { key: "qualified", title: "Qualified", reachedAt: times.leadQualifiedAt },
    { key: "quoting", title: "Quoting", reachedAt: times.createdAt },
    { key: "review", title: "Customer review", reachedAt: times.approvedAt },
    { key: "order", title: "Order and payment", reachedAt: times.respondedAt },
    { key: "won", title: "Won", reachedAt: times.paidAt },
  ];

  return steps.map(({ key, title, reachedAt }, index): PathStep => {
    const time = reachedAt ? shortTime(reachedAt) : null;
    if (index < here) {
      // Steps before quoting have no time when the customer did not come through a lead.
      return { key, title, state: "done", detail: time ?? "Existing customer" };
    }
    if (index > here) return { key, title, state: "upcoming", detail: "Pending" };
    if (won) return { key, title, state: "done", detail: time ?? "Payment received" };
    return {
      key,
      title,
      state: current?.state ?? "current",
      detail: current?.statusText ?? "In progress",
    };
  });
}
