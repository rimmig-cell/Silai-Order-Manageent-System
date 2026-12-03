import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/ui/page-header";
import { LeadForm } from "@/features/leads/components/lead-form";
import { LeadPath } from "@/features/leads/components/lead-path";

export const metadata: Metadata = { title: "New lead | Silal Sales-to-Cash" };

export default function NewLeadPage() {
  return (
    <>
      <Link
        href="/user/leads"
        className="text-muted-foreground hover:text-primary mb-4 inline-flex items-center gap-1.5 text-sm font-medium"
      >
        <ArrowLeft className="size-4" aria-hidden /> All leads
      </Link>
      <PageHeader title="New lead" description="Record a prospective customer." />
      <div className="mb-8">
        <LeadPath status="new" />
      </div>

      <LeadForm />
    </>
  );
}
