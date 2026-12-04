import { Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { CUSTOMER_TYPE_LABELS } from "@/features/customers/constants";
import { LeadPath } from "@/features/leads/components/lead-path";
import { LeadStageActions } from "@/features/leads/components/lead-stage-actions";
import { LeadStatusPill } from "@/features/leads/components/lead-status-pill";
import { LEAD_SOURCE_LABELS, LEAD_STATUS_LABELS, isEditableLead } from "@/features/leads/constants";
import { getMyLead } from "@/features/leads/queries";
import type { LeadDetail } from "@/features/leads/types";
import { formatDateTime } from "@/lib/date";

export const metadata: Metadata = { title: "Lead | Silal Sales-to-Cash" };

function Information({ lead }: { lead: LeadDetail }) {
  const rows: [string, string][] = [
    ...(lead.contactPerson ? [["Contact person", lead.contactPerson] as [string, string]] : []),
    ["Phone", lead.phone],
    ["Email", lead.email ?? "—"],
    ["Lead source", LEAD_SOURCE_LABELS[lead.source]],
    ["Customer type", CUSTOMER_TYPE_LABELS[lead.customerType]],
    ["Farm", lead.farmName ?? "—"],
    ["Emirate", lead.emirate],
    ["Location", lead.location ?? "—"],
    ["Farm size", lead.farmSizeHa ? `${lead.farmSizeHa} ha` : "—"],
    ["Crops", lead.crops ?? "—"],
    ["Created", formatDateTime(lead.createdAt)],
    ["Notes", lead.notes ?? "—"],
  ];

  return (
    <section aria-labelledby="information-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 id="information-heading" className="text-lg font-semibold">
          Lead information
        </h2>
        {isEditableLead(lead.status) ? (
          <Link href={`/user/leads/${lead.id}/edit`} className={buttonVariants()}>
            <Pencil aria-hidden /> Edit details
          </Link>
        ) : null}
      </div>
      <dl className="bg-card shadow-soft grid gap-x-8 gap-y-5 rounded-2xl border p-6 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              {label}
            </dt>
            <dd className="mt-1 text-sm font-medium [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Outcome({ lead }: { lead: LeadDetail }) {
  if (lead.status === "qualified" && lead.customer) {
    return (
      <section className="border-primary/30 bg-accent flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-6">
        <div>
          <h2 className="text-lg font-semibold">Qualified: now customer {lead.customer.code}</h2>
          <p className="text-muted-foreground text-sm">
            You can prepare deals and chat with this customer.
          </p>
        </div>
        <Link
          href={`/user/customers/${lead.customer.id}`}
          className={buttonVariants({ size: "lg" })}
        >
          Open customer
        </Link>
      </section>
    );
  }
  if (lead.status === "disqualified") {
    return (
      <section className="rounded-2xl border border-red-600/30 bg-red-50 p-6">
        <h2 className="text-lg font-semibold">Disqualified</h2>
        <p className="mt-1 text-sm [overflow-wrap:anywhere]">Reason: {lead.disqualifyReason}</p>
      </section>
    );
  }
  return null;
}

function History({ lead }: { lead: LeadDetail }) {
  return (
    <section aria-labelledby="lead-history-heading">
      <h2 id="lead-history-heading" className="mb-3 text-lg font-semibold">
        History
      </h2>
      <ol className="bg-card shadow-soft divide-y rounded-2xl border">
        {lead.events.map((event) => (
          <li key={event.id} className="px-6 py-4 text-sm">
            <p className="font-medium">
              {!event.from
                ? "Lead created"
                : event.from === event.to
                  ? "Details updated"
                  : `${LEAD_STATUS_LABELS[event.from]} → ${LEAD_STATUS_LABELS[event.to]}`}
            </p>
            <p className="text-muted-foreground text-xs">
              {event.actorName} · {formatDateTime(event.at)}
            </p>
            {event.note ? <p className="mt-1 [overflow-wrap:anywhere]">{event.note}</p> : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

async function Lead({ params }: { params: Promise<{ leadId: string }> }) {
  const { leadId } = await params;
  const lead = await getMyLead(leadId);
  if (!lead) notFound();

  return (
    <>
      <PageHeader
        title={lead.name}
        description={`${lead.number} · ${lead.emirate}`}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <LeadStatusPill status={lead.status} />
            {isEditableLead(lead.status) ? (
              <Link
                href={`/user/leads/${lead.id}/edit`}
                className={buttonVariants({ variant: "outline" })}
              >
                <Pencil aria-hidden /> Edit
              </Link>
            ) : null}
          </div>
        }
      />
      <div className="grid gap-8">
        <LeadPath status={lead.status} events={lead.events} />
        <Outcome lead={lead} />
        <LeadStageActions leadId={lead.id} status={lead.status} />
        <Information lead={lead} />
        <History lead={lead} />
      </div>
    </>
  );
}

export default function LeadPage(props: PageProps<"/user/leads/[leadId]">) {
  return (
    <>
      <Link
        href="/user/leads"
        className="text-muted-foreground hover:text-primary mb-4 inline-block text-sm"
      >
        ← All leads
      </Link>
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading lead…</p>}>
        <Lead params={props.params} />
      </Suspense>
    </>
  );
}
