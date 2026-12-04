import Link from "next/link";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Panel } from "@/features/customers/components/profile/panels";
import type { dealsByStage } from "@/features/customers/insights";
import { formatAED } from "@/lib/money";
import { cn } from "@/lib/utils";

const BAR = {
  open: "bg-navy",
  won: "bg-primary",
  lost: "bg-red-700",
  expired: "bg-amber-500",
} as const;

export function DealStages({ rows }: { rows: ReturnType<typeof dealsByStage> }) {
  const max = Math.max(...rows.map((row) => row.count), 1);
  return (
    <Panel id="stages" title="Your deals by stage">
      <ul className="grid gap-3">
        {rows.map((row) => (
          <li key={row.kind} className="grid grid-cols-[5rem_1fr_auto] items-center gap-3 text-sm">
            <span className="font-medium">{row.label}</span>
            <span aria-hidden className="bg-muted h-2.5 overflow-hidden rounded-full">
              <span
                className={cn("block h-full rounded-full", BAR[row.kind])}
                style={{ width: `${(row.count / max) * 100}%` }}
              />
            </span>
            <span className="text-right">
              {row.count} · {formatAED(row.fils)}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function TopCustomers({
  customers,
}: {
  customers: { id: string; name: string; orders: number; paidFils: number }[];
}) {
  return (
    <Panel id="top-customers" title="Top customers by paid value">
      {customers.length === 0 ? (
        <p className="text-muted-foreground text-sm">No paid orders yet.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Customer</TableHead>
              <TableHead scope="col" className="text-right">
                Paid orders
              </TableHead>
              <TableHead scope="col" className="text-right">
                Paid value
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.map((customer) => (
              <TableRow key={customer.id}>
                <TableCell>
                  <Link
                    href={`/user/customers/${customer.id}`}
                    className="text-primary font-medium underline-offset-4 hover:underline"
                  >
                    {customer.name}
                  </Link>
                </TableCell>
                <TableCell className="text-right">{customer.orders}</TableCell>
                <TableCell className="text-right">{formatAED(customer.paidFils)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Panel>
  );
}
