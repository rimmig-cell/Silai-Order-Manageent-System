import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { SalesProductsTable } from "@/features/products/components/products-table";
import { listActiveProductsForSales } from "@/features/products/queries";

export const metadata: Metadata = { title: "Products | Silal Sales-to-Cash" };

async function ProductsList() {
  const products = await listActiveProductsForSales();
  return <SalesProductsTable products={products} />;
}

export default function UserProductsPage() {
  return (
    <>
      <PageHeader
        title="Products"
        description="Available seeds and seedlings with selling prices (read-only)."
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading products…</p>}>
        <ProductsList />
      </Suspense>
    </>
  );
}
