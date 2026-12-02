import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { AdminProductsTable } from "@/features/products/components/products-table";
import { listProducts } from "@/features/products/queries";

export const metadata: Metadata = { title: "Products | Silal Sales-to-Cash" };

async function ProductsList() {
  const products = await listProducts();
  return <AdminProductsTable products={products} />;
}

export default function AdminProductsPage() {
  return (
    <>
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
        <ProductsList />
      </Suspense>
    </>
  );
}
