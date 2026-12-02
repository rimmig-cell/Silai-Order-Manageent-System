import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";
import { Pill } from "@/components/ui/pill";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ResponsePill } from "@/features/quotations/components/quotation-status-badge";
import type { QuotationListItem } from "@/features/quotations/types";
import { formatDate, todayInDubai } from "@/lib/date";
import { formatAED } from "@/lib/money";

/** The customer's approved quotations, with their own response status. */
export function CustomerQuotationsTable({ quotations }: { quotations: QuotationListItem[] }) {
  if (quotations.length === 0) {
    return (
      <EmptyState
        title="No quotations yet"
        description="Approved quotations from Silal will appear here for you to review."
      />
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Quotation</TableHead>
          <TableHead scope="col">Issued</TableHead>
          <TableHead scope="col">Valid until</TableHead>
          <TableHead scope="col" className="text-right">
            Total (incl. VAT)
          </TableHead>
          <TableHead scope="col">Your response</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {quotations.map((quotation) => (
          <TableRow key={quotation.id}>
            <TableCell className="font-mono text-xs">
              <Link
                href={`/customer/quotations/${quotation.id}`}
                className="text-primary underline-offset-4 hover:underline"
              >
                {quotation.number}
              </Link>
            </TableCell>
            <TableCell>{formatDate(quotation.issueDate)}</TableCell>
            <TableCell>{formatDate(quotation.validUntil)}</TableCell>
            <TableCell className="text-right">{formatAED(quotation.totalFils)}</TableCell>
            <TableCell>
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <ResponsePill response={quotation.customerResponse} viewer="customer" />
                {!quotation.customerResponse && isPast(quotation.validUntil) ? (
                  <Pill tone="orange">Expired</Pill>
                ) : null}
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// Valid-until is a UAE date string; compare against today's UAE date.
function isPast(validUntil: string): boolean {
  return validUntil < todayInDubai();
}
