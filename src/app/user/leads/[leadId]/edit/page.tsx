import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { LeadForm } from "@/features/leads/components/lead-form";
import { LeadPath } from "@/features/leads/components/lead-path";
import { isEditableLead } from "@/features/leads/constants";
import { getMyLead } from "@/features/leads/queries";

export const metadata: Metadata = { title: "Edit lead | Silal Sales-to-Cash" };

async function EditLead({ params }: { params: Promise<{ leadId: string }> }) {
  const { leadId } = await params;
  const lead = await getMyLead(leadId);
  if (!lead) notFound();
  // A decided lead is closed: show it instead of a form that could not be saved.
  if (!isEditableLead(lead.status)) redirect(`/user/leads/${lead.id}` as Route);

  return (
    <>
      <Link
        href={`/user/leads/${lead.id}` as Route}
        className="text-muted-foreground hover:text-primary mb-4 inline-block text-sm"
      >
        ← Back to lead
      </Link>
      <PageHeader title={`Edit ${lead.name}`} description={`${lead.number} · ${lead.emirate}`} />
      <div className="grid gap-6">
        <LeadPath status={lead.status} events={lead.events} />
        <LeadForm
          lead={{
            id: lead.id,
            values: {
              source: lead.source,
              customerType: lead.customerType,
              name: lead.name,
              phone: lead.phone,
              email: lead.email ?? "",
              farmName: lead.farmName ?? "",
              emirate: lead.emirate,
              location: lead.location ?? "",
              farmSizeHa: lead.farmSizeHa ?? "",
              crops: lead.crops ?? "",
              notes: lead.notes ?? "",
            },
          }}
        />
      </div>
    </>
  );
}

export default function EditLeadPage(props: PageProps<"/user/leads/[leadId]/edit">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground text-sm">Loading lead…</p>}>
      <EditLead params={props.params} />
    </Suspense>
  );
}
