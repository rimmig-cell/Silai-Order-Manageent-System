import { z } from "zod";

import { CUSTOMER_TYPES, EMIRATES } from "@/features/customers/constants";

/** Optional text field: empty string becomes null. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters.`)
    .optional()
    .transform((value) => value || null);

// Digits with optional +, spaces, dashes or brackets; 7-15 digits (international format).
const PHONE = /^\+?[\d\s\-()]{7,20}$/;

export const customerSchema = z.object({
  customerType: z.enum(CUSTOMER_TYPES, "Choose a customer type."),
  name: z.string().trim().min(2, "Enter the customer or farmer name.").max(120),
  contactPerson: optionalText(120),
  phone: z
    .string()
    .trim()
    .regex(PHONE, "Enter a valid phone number, e.g. +971 50 123 4567.")
    .refine((value) => value.replace(/\D/g, "").length >= 7, "Enter a valid phone number."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .transform((value) => value || null)
    .pipe(z.email("Enter a valid email address.").nullable()),
  farmName: optionalText(120),
  emirate: z.enum(EMIRATES, "Choose an emirate."),
  location: optionalText(200),
  farmSizeHa: z
    .string()
    .trim()
    .optional()
    .transform((value) => value || null)
    .pipe(
      z
        .string()
        .regex(/^\d{1,6}(\.\d{1,2})?$/, "Enter a size like 12.5 (hectares).")
        .nullable(),
    ),
  crops: optionalText(200),
});

export type CustomerInput = z.infer<typeof customerSchema>;

export const idSchema = z.uuid();

export const setActiveSchema = z.object({
  id: z.uuid(),
  active: z.enum(["true", "false"]).transform((value) => value === "true"),
});
