import type { Paged } from "@/lib/pagination";
import { queryPage } from "@/server/db/paginate";
import "server-only";

import { connection } from "next/server";

import { PRODUCT_CATEGORIES, type ProductCategory } from "@/features/products/constants";
import { PRICE_TYPES, type PriceHistoryEntry } from "@/features/products/prices";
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

/** Admin: one page of all products including inactive, with cost prices. */
export async function listProducts(page: number): Promise<Paged<Product>> {
  await requireRole("admin");
  await connection();
  const { rows, info } = await queryPage<ProductRow>(
    `SELECT ${ADMIN_COLUMNS} FROM products ORDER BY category, name, sku`,
    [],
    page,
  );
  return { items: rows.map(toProduct), info };
}

function toSalesProduct(row: SalesProductRow): SalesProduct {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    category: isCategory(row.category) ? row.category : "seed",
    unit: row.unit,
    description: row.description,
    sellingFils: row.selling_price_fils,
    sellingTransportFils: row.selling_price_transport_fils,
    isActive: row.is_active,
  };
}

/** User: one page of active products, selling prices only (no cost). */
export async function listSalesProductsPage(page: number): Promise<Paged<SalesProduct>> {
  await requireRole("admin", "user");
  await connection();
  const { rows, info } = await queryPage<SalesProductRow>(
    `SELECT ${SALES_COLUMNS} FROM products WHERE is_active ORDER BY category, name, sku`,
    [],
    page,
  );
  return { items: rows.map(toSalesProduct), info };
}

/** Admin and User (read-only): every active product, for pickers. Selling prices only. */
export async function listActiveProductsForSales(): Promise<SalesProduct[]> {
  await requireRole("admin", "user");
  await connection();
  const result = await query<SalesProductRow>(
    `SELECT ${SALES_COLUMNS} FROM products WHERE is_active ORDER BY category, name`,
  );
  return result.rows.map(toSalesProduct);
}

/** User: one active product with selling prices only, or null. */
export async function getActiveProductForSales(id: string): Promise<SalesProduct | null> {
  await requireRole("admin", "user");
  await connection();
  if (!idSchema.safeParse(id).success) return null;
  const result = await query<SalesProductRow>(
    `SELECT ${SALES_COLUMNS} FROM products WHERE id = $1 AND is_active`,
    [id],
  );
  const row = result.rows[0];
  return row ? toSalesProduct(row) : null;
}

type PriceHistoryRow = {
  id: string;
  price_type: string;
  old_price_fils: number | null;
  new_price_fils: number | null;
  changed_at: string;
  changed_by_name: string;
};

/** `condition` MUST be a fixed SQL fragment. Newest change first. */
async function loadPriceHistory(
  productId: string,
  condition: string,
): Promise<PriceHistoryEntry[]> {
  if (!idSchema.safeParse(productId).success) return [];
  const result = await query<PriceHistoryRow>(
    `SELECT id, price_type, old_price_fils, new_price_fils, changed_by_name,
            to_char(changed_at AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD HH24:MI') AS changed_at
       FROM product_prices
      WHERE product_id = $1 AND ${condition}
      ORDER BY product_prices.changed_at DESC, price_type`,
    [productId],
  );
  return result.rows.flatMap((row) => {
    const priceType = PRICE_TYPES.find((type) => type === row.price_type);
    if (!priceType) return [];
    return {
      id: row.id,
      priceType,
      oldFils: row.old_price_fils,
      newFils: row.new_price_fils,
      changedAt: row.changed_at,
      changedByName: row.changed_by_name,
    };
  });
}

/** Admin: the full price history of a product, including cost. */
export async function listPriceHistory(productId: string): Promise<PriceHistoryEntry[]> {
  await requireRole("admin");
  await connection();
  return loadPriceHistory(productId, "true");
}

/** User: selling price history of an active product. Cost changes are never returned. */
export async function listSalesPriceHistory(productId: string): Promise<PriceHistoryEntry[]> {
  await requireRole("admin", "user");
  await connection();
  return loadPriceHistory(
    productId,
    `price_type <> 'cost'
       AND EXISTS (SELECT 1 FROM products p WHERE p.id = product_id AND p.is_active)`,
  );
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
