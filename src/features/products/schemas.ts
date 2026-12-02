import { z } from "zod";

import { PRODUCT_CATEGORIES } from "@/features/products/constants";
import { aedToFils } from "@/lib/money";

const AMOUNT_MESSAGE = "Enter an amount in AED like 12.50.";

/** Required AED amount typed in a form -> integer fils. */
const requiredPrice = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Enter the ${label}.`)
    .transform((value, ctx) => {
      const fils = aedToFils(value);
      if (fils === null) {
        ctx.addIssue({ code: "custom", message: AMOUNT_MESSAGE });
        return z.NEVER;
      }
      return fils;
    });

/** Optional AED amount: empty -> null. */
const optionalPrice = z
  .string()
  .trim()
  .optional()
  .transform((value, ctx) => {
    if (!value) return null;
    const fils = aedToFils(value);
    if (fils === null) {
      ctx.addIssue({ code: "custom", message: AMOUNT_MESSAGE });
      return z.NEVER;
    }
    return fils;
  });

export const productSchema = z
  .object({
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9][A-Z0-9-]{1,31}$/, "Use 2-32 letters, numbers or dashes, e.g. SD-TOM-001."),
    name: z.string().trim().min(2, "Enter the product name.").max(120),
    category: z.enum(PRODUCT_CATEGORIES, "Choose seed or seedling."),
    unit: z.string().trim().min(1, "Enter the unit, e.g. packet or tray.").max(60),
    description: z
      .string()
      .trim()
      .max(500, "Keep the description under 500 characters.")
      .optional()
      .transform((value) => value || null),
    costPrice: requiredPrice("cost price"),
    sellingPrice: requiredPrice("selling price"),
    sellingPriceTransport: optionalPrice,
  })
  .superRefine((data, ctx) => {
    if (data.category === "seedling") {
      if (data.sellingPriceTransport === null) {
        ctx.addIssue({
          code: "custom",
          path: ["sellingPriceTransport"],
          message: "Seedlings need a selling price with transport.",
        });
      } else if (data.sellingPriceTransport < data.sellingPrice) {
        ctx.addIssue({
          code: "custom",
          path: ["sellingPriceTransport"],
          message: "The price with transport cannot be lower than the price without.",
        });
      }
    }
  })
  .transform((data) => ({
    ...data,
    // Seeds have a single selling price; ignore any transport price sent for them.
    sellingPriceTransport: data.category === "seedling" ? data.sellingPriceTransport : null,
  }));

export type ProductInput = z.infer<typeof productSchema>;

export const idSchema = z.uuid();

export const setActiveSchema = z.object({
  id: z.uuid(),
  active: z.enum(["true", "false"]).transform((value) => value === "true"),
});
