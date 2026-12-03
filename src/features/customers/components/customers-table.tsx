import { MessageCircle } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";
import { Pill } from "@/components/ui/pill";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { setCustomerActiveAction } from "@/features/customers/actions";
import { CUSTOMER_TYPE_LABELS } from "@/features/customers/constants";
import type { Customer } from "@/features/customers/types";
import { cn } from "@/lib/utils";

/** `manageable` shows Edit / Deactivate controls (Admin only). Otherwise read-only. */
export function CustomersTable({
  customers,
  manageable,
}: {
  customers: Customer[];
  manageable: boolean;
}) {
  if (customers.length === 0) {
    return (
      <EmptyState
        title="No customers yet"
        description="Customers will appear here once they are added."
      />
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Code</TableHead>
          <TableHead scope="col">Name</TableHead>
          <TableHead scope="col">Type</TableHead>
          <TableHead scope="col">Phone</TableHead>
          <TableHead scope="col">Farm</TableHead>
          <TableHead scope="col">Emirate</TableHead>
          {manageable ? (
            <>
              <TableHead scope="col">Status</TableHead>
              <TableHead scope="col">
                <span className="sr-only">Actions</span>
              </TableHead>
            </>
          ) : (
            <TableHead scope="col">
              <span className="sr-only">Actions</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {customers.map((customer) => (
          <TableRow key={customer.id} className={cn(!customer.isActive && "opacity-60")}>
            <TableCell className="font-mono text-xs">{customer.code}</TableCell>
            <TableCell className="font-medium">
              {manageable ? (
                customer.name
              ) : (
                <Link
                  href={`/user/customers/${customer.id}`}
                  className="text-primary underline-offset-4 hover:underline"
                >
                  {customer.name}
                </Link>
              )}
            </TableCell>
            <TableCell>{CUSTOMER_TYPE_LABELS[customer.customerType]}</TableCell>
            <TableCell>{customer.phone}</TableCell>
            <TableCell>{customer.farmName ?? "—"}</TableCell>
            <TableCell>{customer.emirate}</TableCell>
            {manageable ? (
              <>
                <TableCell>
                  <Pill tone={customer.isActive ? "green" : "slate"}>
                    {customer.isActive ? "Active" : "Inactive"}
                  </Pill>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Link
                      href={`/admin/customers/${customer.id}`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      Edit<span className="sr-only"> {customer.name}</span>
                    </Link>
                    <form action={setCustomerActiveAction}>
                      <input type="hidden" name="id" value={customer.id} />
                      <input type="hidden" name="active" value={String(!customer.isActive)} />
                      <Button type="submit" variant="ghost" size="sm">
                        {customer.isActive ? "Deactivate" : "Activate"}
                        <span className="sr-only"> {customer.name}</span>
                      </Button>
                    </form>
                  </div>
                </TableCell>
              </>
            ) : (
              <TableCell>
                <div className="flex justify-end gap-2">
                  <Link
                    href={`/user/customers/${customer.id}`}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    View<span className="sr-only"> {customer.name}</span>
                  </Link>
                  <Link
                    href={`/user/customers/${customer.id}/chat`}
                    className={buttonVariants({ size: "sm" })}
                  >
                    <MessageCircle aria-hidden /> Chat
                    <span className="sr-only"> with {customer.name}</span>
                  </Link>
                </div>
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
