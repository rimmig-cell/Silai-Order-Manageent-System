import type { Route } from "next";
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
import type { AdminDeal } from "@/features/quotations/admin-queries";
import { formatDate } from "@/lib/date";
import { formatAED } from "@/lib/money";

export function AdminDealsTable({ deals }: { deals: AdminDeal[] }) {
  if (deals.length === 0) {
    return <EmptyState title="No deals yet" description="Deals appear here once created." />;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Number</TableHead>
          <TableHead scope="col">Customer</TableHead>
          <TableHead scope="col">Created by</TableHead>
          <TableHead scope="col">Manager</TableHead>
          <TableHead scope="col">Created</TableHead>
          <TableHead scope="col" className="text-right">
            Total (incl. VAT)
          </TableHead>
          <TableHead scope="col">Stage</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {deals.map((deal) => (
          <TableRow key={deal.id}>
            <TableCell>
              <Link
                href={`/admin/deals/${deal.id}` as Route}
                className="text-primary font-mono text-xs font-semibold underline-offset-4 hover:underline"
              >
                {deal.number}
              </Link>
            </TableCell>
            <TableCell className="font-medium">{deal.customerName}</TableCell>
            <TableCell>{deal.createdByName}</TableCell>
            <TableCell>{deal.managerName ?? "—"}</TableCell>
            <TableCell>{formatDate(deal.createdDate)}</TableCell>
            <TableCell className="text-right">{formatAED(deal.totalFils)}</TableCell>
            <TableCell>
              <Pill tone={deal.stage.tone}>{deal.stage.label}</Pill>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
