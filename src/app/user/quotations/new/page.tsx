import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { listActiveCustomers } from "@/features/customers/queries";
import { listDeliveryMethods } from "@/features/delivery/queries";
import { listActiveProductsForSales } from "@/features/products/queries";
import { QuotationForm } from "@/features/quotations/components/quotation-form";

export const metadata: Metadata = { title: "New quotation | Silal Sales-to-Cash" };

async function NewQuotation({
  searchParams,
}: {
  searchParams: PageProps<"/user/quotations/new">["searchParams"];
}) {
  const { customerId } = await searchParams;
  const preselected = typeof customerId === "string" ? customerId : undefined;
  const [customers, products, deliveryMethods] = await Promise.all([
    listActiveCustomers(),
    listActiveProductsForSales(),
    listDeliveryMethods(),
  ]);

  return (
    <QuotationForm
      key={preselected ?? ""}
      defaultCustomerId={preselected}
      customers={customers}
      products={products}
      deliveryMethods={deliveryMethods}
    />
  );
}

export default function NewQuotationPage(props: PageProps<"/user/quotations/new">) {
  return (
    <>
      <PageHeader
        title="New quotation"
        description="Choose a customer, delivery method and products. Prices and VAT are calculated for you."
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
        <NewQuotation searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
