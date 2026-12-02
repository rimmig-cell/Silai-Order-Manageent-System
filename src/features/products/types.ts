import type { ProductCategory } from "@/features/products/constants";

/** Prices are integer fils (1 AED = 100 fils). */
export type Product = {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  unit: string;
  description: string | null;
  costFils: number;
  sellingFils: number;
  /** Seedlings only: selling price when transport is included. */
  sellingTransportFils: number | null;
  isActive: boolean;
};

/** What the User portal may see: no cost price. */
export type SalesProduct = Omit<Product, "costFils">;
