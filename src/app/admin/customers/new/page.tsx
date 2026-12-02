import type { Metadata } from "next";

import { PageHeader } from "@/components/ui/page-header";
import { createCustomerAction } from "@/features/customers/actions";
import { CustomerForm } from "@/features/customers/components/customer-form";

export const metadata: Metadata = { title: "Add customer | Silal Sales-to-Cash" };

export default function NewCustomerPage() {
  return (
    <>
      <PageHeader title="Add customer" />
      <CustomerForm action={createCustomerAction} submitLabel="Create customer" />
    </>
  );
}
