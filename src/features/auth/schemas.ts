import { z } from "zod";

import { ROLES } from "@/features/auth/constants";

export const portalSchema = z.enum(ROLES);

export const loginSchema = z.object({
  portal: portalSchema,
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  password: z.string().min(1, "Enter your password."),
});

export const demoLoginSchema = z.object({ portal: portalSchema });

export const customerPickerSchema = z.object({
  customerId: z.uuid("Choose a customer."),
});

export type LoginInput = z.infer<typeof loginSchema>;
