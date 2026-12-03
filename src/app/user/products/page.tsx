import { Pagination } from "@/components/ui/pagination";
import { parsePage, type SearchParams } from "@/lib/pagination";
import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { SalesProductsTable } from "@/features/products/components/products-table";
import { listSalesProductsPage } from "@/features/products/queries";

export const metadata: Metadata = { title: "Products | Silal Sales-to-Cash" };

async function ProductsList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const { items, info } = await listSalesProductsPage(parsePage(query.page));
  return (
    <>
      <SalesProductsTable products={items} />
      <Pagination info={info} pathname="/user/products" searchParams={query} label="Products" />
    </>
  );
}

export default function UserProductsPage(props: PageProps<"/user/products">) {
  return (
    <>
      <PageHeader
        title="Products"
        description="Available seeds and seedlings with selling prices (read-only)."
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading products…</p>}>
        <ProductsList searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
