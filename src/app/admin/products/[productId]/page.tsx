import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { updateProductAction } from "@/features/products/actions";
import { ProductForm } from "@/features/products/components/product-form";
import { getProduct } from "@/features/products/queries";

export const metadata: Metadata = { title: "Edit product | Silal Sales-to-Cash" };

async function EditProduct({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  const product = await getProduct(productId);
  if (!product) notFound();

  return (
    <>
      <PageHeader title={`Edit ${product.name}`} description={product.sku} />
      <ProductForm
        action={updateProductAction.bind(null, product.id)}
        product={product}
        submitLabel="Save changes"
      />
    </>
  );
}

export default function EditProductPage(props: PageProps<"/admin/products/[productId]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
      <EditProduct params={props.params} />
    </Suspense>
  );
}
