import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { listActiveCustomers } from "@/features/customers/queries";
import { listDeliveryMethods } from "@/features/delivery/queries";
import { listActiveProductsForSales } from "@/features/products/queries";
import { QuotationForm } from "@/features/quotations/components/quotation-form";

export const metadata: Metadata = { title: "New quotation | Silal Sales-to-Cash" };

async function NewQuotation() {
  const [customers, products, deliveryMethods] = await Promise.all([
    listActiveCustomers(),
    listActiveProductsForSales(),
    listDeliveryMethods(),
  ]);

  return (
    <QuotationForm customers={customers} products={products} deliveryMethods={deliveryMethods} />
  );
}

export default function NewQuotationPage() {
  return (
    <>
      <PageHeader
        title="New quotation"
        description="Choose a customer, delivery method and products. Prices and VAT are calculated for you."
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
        <NewQuotation />
      </Suspense>
    </>
  );
}
