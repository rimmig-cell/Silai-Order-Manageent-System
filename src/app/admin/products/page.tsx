import { Pagination } from "@/components/ui/pagination";
import { parsePage, type SearchParams } from "@/lib/pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { AdminProductsTable } from "@/features/products/components/products-table";
import { listProducts } from "@/features/products/queries";

export const metadata: Metadata = { title: "Products | Silal Sales-to-Cash" };

async function ProductsList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const { items, info } = await listProducts(parsePage(query.page));
  return (
    <>
      <AdminProductsTable products={items} />
      <Pagination info={info} pathname="/admin/products" searchParams={query} label="Products" />
    </>
  );
}

export default function AdminProductsPage(props: PageProps<"/admin/products">) {
  return (
    <div data-wide>
      <PageHeader
        title="Products & pricing"
        description="Seeds and seedlings with cost and selling prices (AED)."
        action={
          <Link href="/admin/products/new" className={buttonVariants()}>
            Add product
          </Link>
        }
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading products…</p>}>
        <ProductsList searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
