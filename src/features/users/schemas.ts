import { z } from "zod";

import { customerSchema } from "@/features/customers/schemas";

export const MIN_PASSWORD = 8;

/** A new sales user, created by the Admin. The role is fixed; the manager is chosen. */
export const newUserSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Enter the user's full name.")
      .max(120, "Keep this under 120 characters.")
      .regex(/\p{L}/u, "This must contain letters."),
    email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
    phone: customerSchema.shape.phone,
    jobTitle: z
      .string()
      .trim()
      .max(80, "Keep this under 80 characters.")
      .optional()
      .transform((value) => value || null),
    managerId: z.uuid("Choose a manager."),
    password: z
      .string()
      .min(MIN_PASSWORD, `Use at least ${MIN_PASSWORD} characters.`)
      .max(100, "Keep the password under 100 characters.")
      .regex(/\p{L}/u, "Include at least one letter.")
      .regex(/\d/, "Include at least one number."),
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords do not match.",
  });
