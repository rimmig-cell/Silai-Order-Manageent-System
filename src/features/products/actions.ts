"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { idSchema, productSchema, setActiveSchema } from "@/features/products/schemas";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";
import { isUniqueViolation } from "@/server/db/errors";
import { formValues, type ActionState } from "@/types/action-state";

const GENERIC_ERROR = "Something went wrong saving the product. Please try again.";
const DUPLICATE_SKU = { sku: ["This SKU is already used by another product."] };

export async function createProductAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole("admin");

  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values: formValues(formData),
    };
  }
  const p = parsed.data;

  try {
    await query(
      `INSERT INTO products
         (sku, name, category, unit, description, cost_price_fils, selling_price_fils, selling_price_transport_fils)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        p.sku,
        p.name,
        p.category,
        p.unit,
        p.description,
        p.costPrice,
        p.sellingPrice,
        p.sellingPriceTransport,
      ],
    );
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { status: "error", fieldErrors: DUPLICATE_SKU, values: formValues(formData) };
    }
    console.error("createProduct failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: GENERIC_ERROR, values: formValues(formData) };
  }

  revalidatePath("/admin/products");
  redirect("/admin/products");
}

export async function updateProductAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole("admin");

  if (!idSchema.safeParse(id).success) return { status: "error", message: "Product not found." };
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values: formValues(formData),
    };
  }
  const p = parsed.data;

  try {
    const result = await query(
      `UPDATE products SET
         sku = $2, name = $3, category = $4, unit = $5, description = $6,
         cost_price_fils = $7, selling_price_fils = $8, selling_price_transport_fils = $9,
         updated_at = now()
       WHERE id = $1`,
      [
        id,
        p.sku,
        p.name,
        p.category,
        p.unit,
        p.description,
        p.costPrice,
        p.sellingPrice,
        p.sellingPriceTransport,
      ],
    );
    if (result.rowCount === 0) return { status: "error", message: "Product not found." };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { status: "error", fieldErrors: DUPLICATE_SKU, values: formValues(formData) };
    }
    console.error("updateProduct failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: GENERIC_ERROR, values: formValues(formData) };
  }

  revalidatePath("/admin/products");
  redirect("/admin/products");
}

/** Activate / deactivate (products are never deleted so past quotations stay intact). */
export async function setProductActiveAction(formData: FormData): Promise<void> {
  await requireRole("admin");

  const parsed = setActiveSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;

  try {
    await query("UPDATE products SET is_active = $2, updated_at = now() WHERE id = $1", [
      parsed.data.id,
      parsed.data.active,
    ]);
  } catch (error) {
    console.error("setProductActive failed:", error instanceof Error ? error.message : error);
    return;
  }
  revalidatePath("/admin/products");
}
