import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { updateCustomerAction } from "@/features/customers/actions";
import { CustomerForm } from "@/features/customers/components/customer-form";
import { getCustomer } from "@/features/customers/queries";

export const metadata: Metadata = { title: "Edit customer | Silal Sales-to-Cash" };

async function EditCustomer({ params }: { params: Promise<{ customerId: string }> }) {
  const { customerId } = await params;
  const customer = await getCustomer(customerId);
  if (!customer) notFound();

  return (
    <>
      <PageHeader title={`Edit ${customer.name}`} description={customer.code} />
      <CustomerForm
        action={updateCustomerAction.bind(null, customer.id)}
        customer={customer}
        submitLabel="Save changes"
      />
    </>
  );
}

export default function EditCustomerPage(props: PageProps<"/admin/customers/[customerId]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
      <EditCustomer params={props.params} />
    </Suspense>
  );
}
