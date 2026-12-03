import { UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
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
      <PageHeader
        title="Customers"
        description="Active customers. Open one to see their quotations and orders, or start a chat."
        action={
          <Link href="/user/leads/new" className={buttonVariants({ size: "lg" })}>
            <UserPlus aria-hidden /> New lead
          </Link>
        }
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading customers…</p>}>
        <CustomersList />
      </Suspense>
    </>
  );
}
