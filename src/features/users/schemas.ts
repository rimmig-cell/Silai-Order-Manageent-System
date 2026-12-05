import { z } from "zod";

import { customerSchema } from "@/features/customers/schemas";

export const MIN_PASSWORD = 8;

/** The roles the Admin can give. Admin and customer logins are not created here. */
export const STAFF_ROLES = ["user", "manager"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  user: "Sales user",
  manager: "Manager",
};

/** The reporting line: a sales user reports to a manager, a manager to the Admin. */
export const supervisorRole = (role: StaffRole) => (role === "user" ? "manager" : "admin");

const details = {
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
  role: z.enum(STAFF_ROLES, "Choose a role."),
  managerId: z.uuid("Choose who this person reports to."),
  // A checkbox sends "on" when ticked and nothing at all when not.
  isActive: z
    .string()
    .optional()
    .transform((value) => value === "on"),
};

const passwords = {
  password: z
    .string()
    .min(MIN_PASSWORD, `Use at least ${MIN_PASSWORD} characters.`)
    .max(100, "Keep the password under 100 characters.")
    .regex(/\p{L}/u, "Include at least one letter.")
    .regex(/\d/, "Include at least one number."),
  confirmPassword: z.string(),
};

const matching = (value: { password: string; confirmPassword: string }) =>
  value.password === value.confirmPassword;
const mismatch = { path: ["confirmPassword"], message: "The passwords do not match." };

export const newUserSchema = z.object({ ...details, ...passwords }).refine(matching, mismatch);
export const editUserSchema = z.object(details);
export const passwordSchema = z.object(passwords).refine(matching, mismatch);
export const userIdSchema = z.uuid();
