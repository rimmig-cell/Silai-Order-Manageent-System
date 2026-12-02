import { z } from "zod";

import { MAX_LINES, MAX_QUANTITY } from "@/features/quotations/constants";

const lineSchema = z.object({
  productId: z.uuid("Choose a product."),
  quantity: z
    .string()
    .trim()
    .regex(/^\d{1,6}$/, "Enter a whole number.")
    .transform(Number)
    .refine((n) => n >= 1 && n <= MAX_QUANTITY, `Quantity must be between 1 and ${MAX_QUANTITY}.`),
});

export const quotationSchema = z.object({
  customerId: z.uuid("Choose a customer."),
  deliveryMethod: z.enum(["delivery", "collection"], "Choose a delivery method."),
  notes: z
    .string()
    .trim()
    .max(500, "Keep notes under 500 characters.")
    .optional()
    .transform((value) => value || null),
  intent: z.enum(["draft", "submit"]),
  items: z
    .array(lineSchema)
    .min(1, "Add at least one product.")
    .max(MAX_LINES, `A quotation can have at most ${MAX_LINES} lines.`)
    .refine(
      (items) => new Set(items.map((item) => item.productId)).size === items.length,
      "Each product can only be added once.",
    ),
});

export type QuotationInput = z.infer<typeof quotationSchema>;

/** Reads the repeated productId/quantity fields (in order) into the shape quotationSchema expects. */
export function quotationFormToRaw(formData: FormData) {
  const productIds = formData.getAll("productId").map(String);
  const quantities = formData.getAll("quantity").map(String);
  return {
    customerId: String(formData.get("customerId") ?? ""),
    deliveryMethod: String(formData.get("deliveryMethod") ?? ""),
    notes: String(formData.get("notes") ?? ""),
    intent: String(formData.get("intent") ?? ""),
    items: productIds.map((productId, index) => ({ productId, quantity: quantities[index] ?? "" })),
  };
}

export const quotationIdSchema = z.uuid();

export const decisionSchema = z
  .object({
    decision: z.enum(["approve", "reject"], "Choose approve or reject."),
    comment: z
      .string()
      .trim()
      .max(500, "Keep the comment under 500 characters.")
      .optional()
      .transform((value) => value || null),
  })
  .superRefine((data, ctx) => {
    if (data.decision === "reject" && !data.comment) {
      ctx.addIssue({ code: "custom", path: ["comment"], message: "Give a reason for rejecting." });
    }
  });

export type DecisionInput = z.infer<typeof decisionSchema>;

/** The customer's answer to an approved quotation. */
export const customerResponseSchema = z.object({
  response: z.enum(["accept", "reject"], "Choose accept or reject."),
  comment: z
    .string()
    .trim()
    .max(500, "Keep the comment under 500 characters.")
    .optional()
    .transform((value) => value || null),
});
