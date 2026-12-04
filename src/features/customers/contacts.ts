import { z } from "zod";

import { customerSchema } from "@/features/customers/schemas";

export const CONTACT_LANGUAGES = ["Arabic", "English", "Other"] as const;
export type ContactLanguage = (typeof CONTACT_LANGUAGES)[number];

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter the contact's name.").max(120),
  role: z
    .string()
    .trim()
    .max(80, "Keep this under 80 characters.")
    .optional()
    .transform((value) => value || null),
  phone: customerSchema.shape.phone,
  email: customerSchema.shape.email,
  language: z
    .string()
    .optional()
    .transform((value) => value || null)
    .pipe(z.enum(CONTACT_LANGUAGES, "Choose a language.").nullable()),
});

export type Contact = {
  id: string;
  name: string;
  role: string | null;
  phone: string;
  email: string | null;
  language: string | null;
};
