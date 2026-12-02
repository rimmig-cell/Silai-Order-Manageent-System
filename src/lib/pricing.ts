// Quotation pricing rules (pure, framework-free). Money is integer fils; never floats.
// Plain TypeScript with type-only imports so scripts/seed.mjs can import it directly.

export const VAT_PERCENT = 5;
export const VALIDITY_DAYS = 5;

export type DeliveryCode = "delivery" | "collection";

/** Orders with a gross margin below this (15.0%, in basis points) are flagged for the Manager. */
export const LOW_MARGIN_BPS = 1500;

/**
 * Gross margin on goods: selling subtotal minus product cost. Delivery charge and VAT are not
 * part of it (there is no delivery cost data). `bps` is basis points (1500 = 15.0%).
 */
export function calculateMargin(subtotalFils: number, costFils: number) {
  const marginFils = subtotalFils - costFils;
  const bps = subtotalFils > 0 ? Math.round((marginFils * 10000) / subtotalFils) : 0;
  return { marginFils, bps };
}

/** 1534 -> "15.3%". */
export function formatMargin(bps: number): string {
  return `${(bps / 100).toFixed(1)}%`;
}

export type PricedProduct = {
  category: "seed" | "seedling";
  sellingFils: number;
  sellingTransportFils: number | null;
};

/**
 * The applicable unit price: seedlings use the with-transport price when Silal delivers,
 * and the base price on collection. Seeds always use the base selling price.
 */
export function unitPriceFils(product: PricedProduct, delivery: DeliveryCode): number {
  if (
    product.category === "seedling" &&
    delivery === "delivery" &&
    product.sellingTransportFils !== null
  ) {
    return product.sellingTransportFils;
  }
  return product.sellingFils;
}

/** 5% VAT, rounded half-up to the nearest fils using integer arithmetic. */
export function vatFils(taxableFils: number): number {
  return Math.floor((taxableFils * VAT_PERCENT + 50) / 100);
}

export type QuotationTotals = {
  lineTotals: number[];
  subtotalFils: number;
  deliveryChargeFils: number;
  taxableFils: number;
  vatFils: number;
  totalFils: number;
};

/** VAT applies to goods plus the delivery charge. */
export function calculateTotals(
  lines: { unitPriceFils: number; quantity: number }[],
  deliveryChargeFils: number,
): QuotationTotals {
  const lineTotals = lines.map((line) => line.unitPriceFils * line.quantity);
  const subtotalFils = lineTotals.reduce((sum, value) => sum + value, 0);
  const taxableFils = subtotalFils + deliveryChargeFils;
  const vat = vatFils(taxableFils);
  return {
    lineTotals,
    subtotalFils,
    deliveryChargeFils,
    taxableFils,
    vatFils: vat,
    totalFils: taxableFils + vat,
  };
}
