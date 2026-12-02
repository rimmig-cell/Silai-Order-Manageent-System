import { z } from "zod";

import { aedToFils } from "@/lib/money";

export const deliveryMethodSchema = z.object({
  code: z.enum(["delivery", "collection"]),
  charge: z
    .string()
    .trim()
    .min(1, "Enter the charge (0 for free).")
    .transform((value, ctx) => {
      const fils = aedToFils(value);
      if (fils === null) {
        ctx.addIssue({ code: "custom", message: "Enter an amount in AED like 150.00." });
        return z.NEVER;
      }
      return fils;
    }),
});
