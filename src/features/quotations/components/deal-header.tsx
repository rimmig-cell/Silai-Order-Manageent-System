import { Pill, type PillTone } from "@/components/ui/pill";
import { CUSTOMER_TYPE_LABELS } from "@/features/customers/constants";
import { Avatar, initials } from "@/features/customers/components/profile/profile-header";
import { LEAD_SOURCE_LABELS } from "@/features/leads/constants";
import type { DealContext } from "@/features/quotations/deal-queries";
import { duration, shortTime } from "@/features/quotations/path";
import type { QuotationProgress } from "@/features/quotations/stages";
import type { QuotationDetail } from "@/features/quotations/types";
import { formatDate } from "@/lib/date";
import { formatAED } from "@/lib/money";

const OUTCOMES: Record<QuotationProgress["outcome"], { label: string; tone: PillTone }> = {
  in_progress: { label: "In progress", tone: "lime" },
  action_needed: { label: "Action needed", tone: "gold" },
  stopped: { label: "Closed", tone: "red" },
  completed: { label: "Won", tone: "green" },
};

/** "Liwa Farm · Dec 2026 Tomato and Cucumber" */
function dealTitle(quotation: QuotationDetail) {
  const month = formatDate(quotation.issueDate).split(" ").slice(1).join(" ");
  const names = quotation.items.map((item) => item.name);
  const products = names.length > 2 ? `${names[0]} +${names.length - 1} more` : names.join(" and ");
  return `${quotation.customerName} · ${month} ${products}`;
}

const chip = "bg-muted text-muted-foreground rounded-lg px-2.5 py-1 text-sm";

export function DealHeader({
  quotation,
  context,
  progress,
}: {
  quotation: QuotationDetail;
  context: DealContext;
  progress: QuotationProgress;
}) {
  const { times } = context;
  const outcome = OUTCOMES[progress.outcome];
  const started = times.leadCreatedAt ?? times.createdAt;
  const place = [context.farmName, context.location].filter(Boolean).join(" · ");

  return (
    <header className="bg-card shadow-soft rounded-2xl border p-4">
      <div className="flex flex-wrap items-center gap-4">
        <span
          aria-hidden
          className="bg-primary flex size-12 shrink-0 items-center justify-center rounded-xl text-base font-semibold text-white"
        >
          {initials(quotation.customerName)}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-navy text-lg font-semibold tracking-tight [overflow-wrap:anywhere]">
            {dealTitle(quotation)}
          </h1>
          <ul aria-label="Deal facts" className="mt-1 flex flex-wrap items-center gap-2">
            <li className={`${chip} font-mono`}>{quotation.number}</li>
            <li>
              <Pill tone={outcome.tone}>{outcome.label}</Pill>
            </li>
            {times.paidAt ? (
              <li>
                <Pill tone="green">Paid</Pill>
              </li>
            ) : null}
            {context.leadSource ? (
              <li className={chip}>Source {LEAD_SOURCE_LABELS[context.leadSource]}</li>
            ) : null}
            <li className={chip}>
              {CUSTOMER_TYPE_LABELS[context.customerType]} · {quotation.customerEmirate}
            </li>
          </ul>
        </div>
      </div>

      <dl className="mt-3 flex flex-wrap items-start justify-between gap-x-8 gap-y-3 border-t pt-3">
        <div>
          <dt className="text-muted-foreground text-sm">Deal value (AED, incl. VAT)</dt>
          <dd className="text-xl font-semibold tracking-tight">
            {formatAED(quotation.totalFils).replace(/^AED\s*/, "")}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-sm">{times.paidAt ? "Won" : "Valid until"}</dt>
          <dd className="font-semibold">
            {times.paidAt ? shortTime(times.paidAt) : formatDate(quotation.validUntil)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-sm">Delivery</dt>
          <dd className="font-semibold">{quotation.deliveryMethodName}</dd>
          {place ? <dd className="text-muted-foreground text-sm font-medium">{place}</dd> : null}
        </div>
        <div>
          <dt className="text-muted-foreground text-sm">Owner</dt>
          <dd className="flex items-center gap-2 font-semibold">
            <Avatar name={quotation.createdByName} className="size-7 text-[10px]" />
            {quotation.createdByName}
          </dd>
        </div>
        {times.paidAt ? (
          <div>
            <dt className="text-muted-foreground text-sm">
              {times.leadCreatedAt ? "Enquiry to cash" : "Deal to cash"}
            </dt>
            <dd className="font-semibold">{duration(started, times.paidAt)}</dd>
          </div>
        ) : progress.outcome !== "stopped" ? (
          <div>
            <dt className="text-muted-foreground text-sm">Open for</dt>
            <dd className="font-semibold">{duration(started, context.now)}</dd>
          </div>
        ) : null}
      </dl>
    </header>
  );
}
