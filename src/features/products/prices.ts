export const PRICE_TYPES = ["selling", "selling_transport", "cost"] as const;
export type PriceType = (typeof PRICE_TYPES)[number];

export const PRICE_TYPE_LABELS: Record<PriceType, string> = {
  selling: "Selling price",
  selling_transport: "Selling price with transport",
  cost: "Cost price",
};

/** The prices a product holds, in integer fils. null = that price does not apply. */
export type PriceSet = Record<PriceType, number | null>;

/** One child record of a product: a single price moving from an old value to a new one. */
export type PriceChange = {
  priceType: PriceType;
  oldFils: number | null;
  newFils: number | null;
};

export type PriceHistoryEntry = PriceChange & {
  id: string;
  /** "YYYY-MM-DD HH:MM", UAE time. */
  changedAt: string;
  changedByName: string;
};

/** The records to store when a product goes from `before` (null for a new product) to `after`. */
export function priceChanges(before: PriceSet | null, after: PriceSet): PriceChange[] {
  return PRICE_TYPES.map((priceType) => ({
    priceType,
    oldFils: before?.[priceType] ?? null,
    newFils: after[priceType],
  })).filter((change) => change.oldFils !== change.newFils);
}

export type PriceMovement = "set" | "increased" | "reduced" | "removed";

export function priceMovement({ oldFils, newFils }: PriceChange): PriceMovement {
  if (newFils === null) return "removed";
  if (oldFils === null) return "set";
  return newFils > oldFils ? "increased" : "reduced";
}

/** Percentage change to one decimal, e.g. "+8.3%". null when there is nothing to compare with. */
export function percentChange({ oldFils, newFils }: PriceChange): string | null {
  if (!oldFils || newFils === null) return null;
  const percent = ((newFils - oldFils) / oldFils) * 100;
  return `${percent > 0 ? "+" : ""}${percent.toFixed(1)}%`;
}
