import type { Metadata } from "next";

import { PageHeader } from "@/components/ui/page-header";
import { createProductAction } from "@/features/products/actions";
import { ProductForm } from "@/features/products/components/product-form";

export const metadata: Metadata = { title: "Add product | Silal Sales-to-Cash" };

export default function NewProductPage() {
  return (
    <>
      <PageHeader title="Add product" />
      <ProductForm action={createProductAction} submitLabel="Create product" />
    </>
  );
}
