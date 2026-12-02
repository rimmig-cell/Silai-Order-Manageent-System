import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { CustomersTable } from "@/features/customers/components/customers-table";
import { listActiveCustomers } from "@/features/customers/queries";

export const metadata: Metadata = { title: "Customers | Silal Sales-to-Cash" };

async function CustomersList() {
  const customers = await listActiveCustomers();
  return <CustomersTable customers={customers} manageable={false} />;
}

export default function UserCustomersPage() {
  return (
    <>
      <PageHeader title="Customers" description="Active customers (read-only)." />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading customers…</p>}>
        <CustomersList />
      </Suspense>
    </>
  );
}
