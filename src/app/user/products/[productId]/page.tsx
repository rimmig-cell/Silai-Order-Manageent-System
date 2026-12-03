import type { SearchParams } from "@/lib/pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { ProductPrices } from "@/features/products/components/product-prices";
import { PRODUCT_CATEGORY_LABELS } from "@/features/products/constants";
import { getActiveProductForSales, listSalesPriceHistory } from "@/features/products/queries";

export const metadata: Metadata = { title: "Product prices | Silal Sales-to-Cash" };

async function ProductView({
  params,
  searchParams,
}: {
  params: Promise<{ productId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ productId }, query] = await Promise.all([params, searchParams]);
  const [product, history] = await Promise.all([
    getActiveProductForSales(productId),
    listSalesPriceHistory(productId),
  ]);
  if (!product) notFound();

  return (
    <>
      <PageHeader
        title={product.name}
        description={`${product.sku} · ${PRODUCT_CATEGORY_LABELS[product.category]} · per ${product.unit}`}
        action={
          <Link href="/user/products" className={buttonVariants({ variant: "outline" })}>
            Back to products
          </Link>
        }
      />
      <ProductPrices
        current={{ selling: product.sellingFils, selling_transport: product.sellingTransportFils }}
        history={history}
        paging={{ pathname: `/user/products/${product.id}`, searchParams: query }}
      />
    </>
  );
}

export default function UserProductPage(props: PageProps<"/user/products/[productId]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
      <ProductView params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
