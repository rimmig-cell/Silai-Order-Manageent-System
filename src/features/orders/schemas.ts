import { z } from "zod";

export const orderIdSchema = z.uuid();

/** Manager's decision on a sales order. Rejecting needs a reason. */
export const orderDecisionSchema = z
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
