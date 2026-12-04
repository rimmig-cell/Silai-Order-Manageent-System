import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { createCustomerAction } from "@/features/customers/actions";
import { CustomerForm } from "@/features/customers/components/customer-form";
import { listSalesOwners } from "@/features/users/queries";

export const metadata: Metadata = { title: "Add customer | Silal Sales-to-Cash" };

async function NewCustomer() {
  return (
    <CustomerForm
      action={createCustomerAction}
      owners={await listSalesOwners()}
      submitLabel="Create customer"
    />
  );
}

export default function NewCustomerPage() {
  return (
    <>
      <PageHeader title="Add customer" />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
        <NewCustomer />
      </Suspense>
    </>
  );
}
