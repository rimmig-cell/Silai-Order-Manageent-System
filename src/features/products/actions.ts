"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { priceChanges, type PriceSet } from "@/features/products/prices";
import { recordPriceChanges } from "@/features/products/record-prices";
import {
  idSchema,
  productSchema,
  setActiveSchema,
  type ProductInput,
} from "@/features/products/schemas";
import { requireRole } from "@/server/auth/session";
import { query, withTransaction } from "@/server/db/client";
import { isUniqueViolation } from "@/server/db/errors";
import { formValues, type ActionState } from "@/types/action-state";

const GENERIC_ERROR = "Something went wrong saving the product. Please try again.";
const DUPLICATE_SKU = { sku: ["This SKU is already used by another product."] };

type PriceRow = {
  cost_price_fils: number;
  selling_price_fils: number;
  selling_price_transport_fils: number | null;
};

function toPriceSet(p: ProductInput): PriceSet {
  return { cost: p.costPrice, selling: p.sellingPrice, selling_transport: p.sellingPriceTransport };
}

export async function createProductAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("admin");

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
    await withTransaction(async (client) => {
      const inserted = await client.query<{ id: string }>(
        `INSERT INTO products
           (sku, name, category, unit, description, cost_price_fils, selling_price_fils, selling_price_transport_fils)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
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
      const id = inserted.rows[0]?.id;
      if (!id) throw new Error("Product insert returned no id.");
      await recordPriceChanges(client, id, priceChanges(null, toPriceSet(p)), user);
    });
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
  const user = await requireRole("admin");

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
    const found = await withTransaction(async (client) => {
      // Lock the row so two saves cannot both record a change from the same old price.
      const current = await client.query<PriceRow>(
        `SELECT cost_price_fils, selling_price_fils, selling_price_transport_fils
           FROM products WHERE id = $1 FOR UPDATE`,
        [id],
      );
      const before = current.rows[0];
      if (!before) return false;

      await client.query(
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
      const changes = priceChanges(
        {
          cost: before.cost_price_fils,
          selling: before.selling_price_fils,
          selling_transport: before.selling_price_transport_fils,
        },
        toPriceSet(p),
      );
      await recordPriceChanges(client, id, changes, user);
      return true;
    });
    if (!found) return { status: "error", message: "Product not found." };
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
