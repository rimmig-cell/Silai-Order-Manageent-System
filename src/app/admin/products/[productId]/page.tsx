import type { SearchParams } from "@/lib/pagination";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { updateProductAction } from "@/features/products/actions";
import { ProductForm } from "@/features/products/components/product-form";
import { ProductPrices } from "@/features/products/components/product-prices";
import { getProduct, listPriceHistory } from "@/features/products/queries";

export const metadata: Metadata = { title: "Edit product | Silal Sales-to-Cash" };

async function EditProduct({
  params,
  searchParams,
}: {
  params: Promise<{ productId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ productId }, query] = await Promise.all([params, searchParams]);
  const [product, history] = await Promise.all([
    getProduct(productId),
    listPriceHistory(productId),
  ]);
  if (!product) notFound();

  return (
    <>
      <PageHeader title={`Edit ${product.name}`} description={product.sku} />
      <ProductForm
        action={updateProductAction.bind(null, product.id)}
        product={product}
        submitLabel="Save changes"
      />
      <div className="mt-10">
        <ProductPrices
          current={{
            selling: product.sellingFils,
            selling_transport: product.sellingTransportFils,
            cost: product.costFils,
          }}
          history={history}
          paging={{ pathname: `/admin/products/${product.id}`, searchParams: query }}
        />
      </div>
    </>
  );
}

export default function EditProductPage(props: PageProps<"/admin/products/[productId]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
      <EditProduct params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
