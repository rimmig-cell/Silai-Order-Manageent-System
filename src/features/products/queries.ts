import "server-only";

import { connection } from "next/server";

import { PRODUCT_CATEGORIES, type ProductCategory } from "@/features/products/constants";
import { idSchema } from "@/features/products/schemas";
import type { Product, SalesProduct } from "@/features/products/types";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";

type ProductRow = {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  description: string | null;
  cost_price_fils: number;
  selling_price_fils: number;
  selling_price_transport_fils: number | null;
  is_active: boolean;
};

type SalesProductRow = Omit<ProductRow, "cost_price_fils">;

function isCategory(value: string): value is ProductCategory {
  return (PRODUCT_CATEGORIES as readonly string[]).includes(value);
}

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    category: isCategory(row.category) ? row.category : "seed",
    unit: row.unit,
    description: row.description,
    costFils: row.cost_price_fils,
    sellingFils: row.selling_price_fils,
    sellingTransportFils: row.selling_price_transport_fils,
    isActive: row.is_active,
  };
}

const ADMIN_COLUMNS = `id, sku, name, category, unit, description, cost_price_fils,
  selling_price_fils, selling_price_transport_fils, is_active`;

// Deliberately omits cost_price_fils: cost is Admin-only.
const SALES_COLUMNS = `id, sku, name, category, unit, description,
  selling_price_fils, selling_price_transport_fils, is_active`;

/** Admin: every product including inactive, with cost prices. */
export async function listProducts(): Promise<Product[]> {
  await requireRole("admin");
  await connection();
  const result = await query<ProductRow>(
    `SELECT ${ADMIN_COLUMNS} FROM products ORDER BY category, name`,
  );
  return result.rows.map(toProduct);
}

/** Admin and User (read-only): active products, selling prices only (no cost). */
export async function listActiveProductsForSales(): Promise<SalesProduct[]> {
  await requireRole("admin", "user");
  await connection();
  const result = await query<SalesProductRow>(
    `SELECT ${SALES_COLUMNS} FROM products WHERE is_active ORDER BY category, name`,
  );
  return result.rows.map((row) => ({
    id: row.id,
    sku: row.sku,
    name: row.name,
    category: isCategory(row.category) ? row.category : "seed",
    unit: row.unit,
    description: row.description,
    sellingFils: row.selling_price_fils,
    sellingTransportFils: row.selling_price_transport_fils,
    isActive: row.is_active,
  }));
}

/** Admin: one product for the edit form, or null if the id is invalid / not found. */
export async function getProduct(id: string): Promise<Product | null> {
  await requireRole("admin");
  await connection();
  if (!idSchema.safeParse(id).success) return null;
  const result = await query<ProductRow>(`SELECT ${ADMIN_COLUMNS} FROM products WHERE id = $1`, [
    id,
  ]);
  const row = result.rows[0];
  return row ? toProduct(row) : null;
}
