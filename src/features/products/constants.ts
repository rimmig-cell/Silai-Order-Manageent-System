export const PRODUCT_CATEGORIES = ["seed", "seedling"] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const PRODUCT_CATEGORY_LABELS: Record<ProductCategory, string> = {
  seed: "Seed",
  seedling: "Seedling",
};
