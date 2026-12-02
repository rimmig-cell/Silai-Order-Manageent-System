import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { CustomersTable } from "@/features/customers/components/customers-table";
import { listCustomers } from "@/features/customers/queries";

export const metadata: Metadata = { title: "Customers | Silal Sales-to-Cash" };

async function CustomersList() {
  const customers = await listCustomers();
  return <CustomersTable customers={customers} manageable />;
}

export default function AdminCustomersPage() {
  return (
    <>
      <PageHeader
        title="Customers"
        description="Farmers and cash customers, with contact and farm details."
        action={
          <Link href="/admin/customers/new" className={buttonVariants()}>
            Add customer
          </Link>
        }
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading customers…</p>}>
        <CustomersList />
      </Suspense>
    </>
  );
}
