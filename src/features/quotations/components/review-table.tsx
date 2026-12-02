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
import { QuotationStatusBadge } from "@/features/quotations/components/quotation-status-badge";
import type { QuotationListItem } from "@/features/quotations/types";
import { formatDate } from "@/lib/date";
import { formatAED } from "@/lib/money";

/** Manager list: shows who prepared each quotation and links to the review screen. */
export function ReviewTable({
  quotations,
  empty,
}: {
  quotations: QuotationListItem[];
  empty: string;
}) {
  if (quotations.length === 0) {
    return <EmptyState title={empty} />;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Number</TableHead>
          <TableHead scope="col">Customer</TableHead>
          <TableHead scope="col">Prepared by</TableHead>
          <TableHead scope="col">Valid until</TableHead>
          <TableHead scope="col" className="text-right">
            Total (incl. VAT)
          </TableHead>
          <TableHead scope="col">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {quotations.map((quotation) => (
          <TableRow key={quotation.id}>
            <TableCell className="font-mono text-xs">
              <Link
                href={`/manager/quotations/${quotation.id}`}
                className="text-primary underline-offset-4 hover:underline"
              >
                {quotation.number}
              </Link>
            </TableCell>
            <TableCell className="font-medium">{quotation.customerName}</TableCell>
            <TableCell>{quotation.createdByName}</TableCell>
            <TableCell>{formatDate(quotation.validUntil)}</TableCell>
            <TableCell className="text-right">{formatAED(quotation.totalFils)}</TableCell>
            <TableCell>
              <QuotationStatusBadge
                status={quotation.status}
                isExpired={quotation.isExpired}
                customerResponse={quotation.customerResponse}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
