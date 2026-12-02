import { z } from "zod";

import { CARD_OUTCOMES, OFFLINE_METHODS, PAYMENT_METHODS } from "@/features/payments/constants";
import { addDays } from "@/lib/date";

export const paymentIdSchema = z.uuid();
export const orderIdSchema = z.uuid();
export const methodParamSchema = z.enum(PAYMENT_METHODS);

/** The ONLY thing the simulated card checkout submits: which test scenario was chosen. */
export const cardPaymentSchema = z.object({
  outcome: z.enum(CARD_OUTCOMES, "Choose a test scenario."),
});

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date.");

/**
 * Bank transfer / cheque / PDC details. `today` is the UAE date (YYYY-MM-DD), passed in so the
 * rules are testable:
 *  - cheque: dated today or in the past (up to 6 months back),
 *  - PDC: dated in the future (up to 12 months ahead).
 */
export function offlinePaymentSchema(today: string) {
  return z
    .object({
      method: z.enum(OFFLINE_METHODS, "Choose a payment method."),
      reference: z
        .string()
        .trim()
        .min(3, "Enter the reference (at least 3 characters).")
        .max(60, "Keep the reference under 60 characters."),
      chequeDate: z
        .string()
        .trim()
        .optional()
        .transform((value) => value || null)
        .pipe(isoDate.nullable()),
    })
    .superRefine((data, ctx) => {
      if (data.method === "bank_transfer") return;
      const label = data.method === "pdc" ? "PDC date" : "cheque date";
      if (!data.chequeDate) {
        ctx.addIssue({ code: "custom", path: ["chequeDate"], message: `Enter the ${label}.` });
        return;
      }
      if (data.method === "cheque") {
        if (data.chequeDate > today) {
          ctx.addIssue({
            code: "custom",
            path: ["chequeDate"],
            message:
              "A cheque cannot be dated in the future. Use a post-dated cheque (PDC) instead.",
          });
        } else if (data.chequeDate < addDays(today, -180)) {
          ctx.addIssue({
            code: "custom",
            path: ["chequeDate"],
            message: "This cheque is more than 6 months old.",
          });
        }
      } else if (data.chequeDate <= today) {
        ctx.addIssue({
          code: "custom",
          path: ["chequeDate"],
          message: "A post-dated cheque must be dated after today.",
        });
      } else if (data.chequeDate > addDays(today, 365)) {
        ctx.addIssue({
          code: "custom",
          path: ["chequeDate"],
          message: "A PDC cannot be dated more than 12 months ahead.",
        });
      }
    })
    .transform((data) => ({
      ...data,
      // Bank transfers have no cheque date.
      chequeDate: data.method === "bank_transfer" ? null : data.chequeDate,
    }));
}

/** The Manager's decision on a payment. Rejecting needs a reason. */
export const paymentDecisionSchema = z
  .object({
    decision: z.enum(["verify", "reject"], "Choose verify or reject."),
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
