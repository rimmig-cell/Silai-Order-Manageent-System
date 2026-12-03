import "server-only";

import type { PoolClient } from "pg";

import type { PriceChange } from "@/features/products/prices";

/** Appends price history rows. Call inside the same transaction that writes the product. */
export async function recordPriceChanges(
  client: PoolClient,
  productId: string,
  changes: PriceChange[],
  user: { id: string; fullName: string },
) {
  for (const change of changes) {
    await client.query(
      `INSERT INTO product_prices
         (product_id, price_type, old_price_fils, new_price_fils, changed_by, changed_by_name)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [productId, change.priceType, change.oldFils, change.newFils, user.id, user.fullName],
    );
  }
}
