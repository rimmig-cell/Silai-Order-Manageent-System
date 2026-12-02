import { describe, expect, it } from "vitest";

import { productSchema } from "@/features/products/schemas";

const seed = {
  sku: "sd-tom-001",
  name: "Tomato F1 Hybrid Seeds",
  category: "seed",
  unit: "packet (1,000 seeds)",
  costPrice: "45",
  sellingPrice: "60.50",
};

const seedling = {
  ...seed,
  sku: "sl-tom-001",
  category: "seedling",
  unit: "tray (104 plants)",
  sellingPriceTransport: "75",
};

describe("productSchema", () => {
  it("converts AED to integer fils and upper-cases the SKU", () => {
    const result = productSchema.safeParse(seed);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.sku).toBe("SD-TOM-001");
      expect(result.data.costPrice).toBe(4500);
      expect(result.data.sellingPrice).toBe(6050);
    }
  });

  it("ignores a transport price on seeds", () => {
    const result = productSchema.safeParse({ ...seed, sellingPriceTransport: "99" });
    expect(result.success && result.data.sellingPriceTransport).toBeNull();
  });

  it("requires a transport price for seedlings", () => {
    const result = productSchema.safeParse({ ...seedling, sellingPriceTransport: "" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path[0] === "sellingPriceTransport")).toBe(true);
    }
  });

  it("accepts a valid seedling and rejects transport below the base price", () => {
    const ok = productSchema.safeParse({ ...seedling, sellingPrice: "60" });
    expect(ok.success && ok.data.sellingPriceTransport).toBe(7500);
    expect(productSchema.safeParse({ ...seedling, sellingPrice: "80" }).success).toBe(false);
  });

  it("rejects invalid prices and SKUs", () => {
    expect(productSchema.safeParse({ ...seed, costPrice: "12.345" }).success).toBe(false);
    expect(productSchema.safeParse({ ...seed, sellingPrice: "" }).success).toBe(false);
    expect(productSchema.safeParse({ ...seed, sku: "a b" }).success).toBe(false);
    expect(productSchema.safeParse({ ...seed, category: "tool" }).success).toBe(false);
  });
});
