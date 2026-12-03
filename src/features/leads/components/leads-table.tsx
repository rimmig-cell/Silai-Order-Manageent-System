import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LeadStatusPill } from "@/features/leads/components/lead-status-pill";
import { LEAD_SOURCE_LABELS } from "@/features/leads/constants";
import type { LeadListItem } from "@/features/leads/types";
import { formatDateTime } from "@/lib/date";

export function LeadsTable({ leads }: { leads: LeadListItem[] }) {
  if (leads.length === 0) {
    return (
      <EmptyState
        title="No leads yet"
        description="Record your first prospective customer with the New lead button."
      />
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Lead</TableHead>
          <TableHead scope="col">Name</TableHead>
          <TableHead scope="col">Contact person</TableHead>
          <TableHead scope="col">Phone</TableHead>
          <TableHead scope="col">Emirate</TableHead>
          <TableHead scope="col">Source</TableHead>
          <TableHead scope="col">Created</TableHead>
          <TableHead scope="col">Stage</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {leads.map((lead) => (
          <TableRow key={lead.id}>
            <TableCell className="font-mono text-xs">{lead.number}</TableCell>
            <TableCell className="font-medium">
              <Link
                href={`/user/leads/${lead.id}`}
                className="text-primary underline-offset-4 hover:underline"
              >
                {lead.name}
              </Link>
            </TableCell>
            <TableCell>{lead.contactPerson}</TableCell>
            <TableCell>{lead.phone}</TableCell>
            <TableCell>{lead.emirate}</TableCell>
            <TableCell>{LEAD_SOURCE_LABELS[lead.source]}</TableCell>
            <TableCell>{formatDateTime(lead.createdAt)}</TableCell>
            <TableCell>
              <LeadStatusPill status={lead.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
