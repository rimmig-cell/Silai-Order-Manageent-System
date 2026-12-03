import { z } from "zod";

import { customerSchema } from "@/features/customers/schemas";
import { LEAD_SOURCES, MAX_STAGE_NOTE, MIN_DISQUALIFY_REASON } from "@/features/leads/constants";
import { normalizePhone } from "@/lib/phone";

const HAS_LETTER = /\p{L}/u;
const PHONE = /^\+?[\d\s\-()]{7,20}$/;

const personName = (missing: string) =>
  z
    .string(missing)
    .trim()
    .min(2, missing)
    .max(120, "Keep this under 120 characters.")
    .regex(HAS_LETTER, "This must contain letters.");

/** A lead collects everything a customer record needs, plus how it reached us. */
export const leadSchema = customerSchema.extend({
  source: z.enum(LEAD_SOURCES, "Choose a lead source."),
  name: personName("Enter the farm, company or farmer name."),
  contactPerson: personName("Enter the contact person's name."),
  phone: z
    .string("Enter a phone number.")
    .trim()
    .regex(PHONE, "Enter a valid phone number, e.g. +971 50 123 4567.")
    .refine((value) => {
      const digits = normalizePhone(value);
      // 8-15 digits, and not one digit repeated (00000000, 11111111...).
      return (
        digits.length >= 8 && digits.length <= 15 && !/^(\d)\1+$/.test(value.replace(/\D/g, ""))
      );
    }, "Enter a real phone number, including the area or mobile code."),
  notes: z
    .string()
    .trim()
    .max(1000, "Keep notes under 1000 characters.")
    .optional()
    .transform((value) => value || null),
});

export type LeadInput = z.infer<typeof leadSchema>;

export const leadIdSchema = z.uuid();

export const stageChangeSchema = z
  .object({
    to: z.enum(["in_progress", "qualified", "disqualified"], "Choose the next stage."),
    note: z
      .string()
      .trim()
      .max(MAX_STAGE_NOTE, `Keep the note under ${MAX_STAGE_NOTE} characters.`)
      .optional()
      .transform((value) => value || null),
  })
  .superRefine((value, context) => {
    if (value.to === "disqualified" && (value.note?.length ?? 0) < MIN_DISQUALIFY_REASON) {
      context.addIssue({
        code: "custom",
        path: ["note"],
        message: "Give the reason for disqualifying this lead.",
      });
    }
  });
