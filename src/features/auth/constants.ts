export const ROLES = ["admin", "user", "manager", "customer"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  user: "User",
  manager: "Manager",
  customer: "Customer",
};

/** Each role has exactly one portal; the portal slug equals the role. */
export const PORTAL_HOME = {
  admin: "/admin",
  user: "/user",
  manager: "/manager",
  customer: "/customer",
} as const satisfies Record<Role, string>;

export const DEMO_PASSWORD = "Demo@12345";

export const DEMO_ACCOUNTS: Record<Role, { email: string; name: string }> = {
  admin: { email: "admin@demo.silal.example", name: "Omar Al Mazrouei" },
  user: { email: "user@demo.silal.example", name: "Fatima Al Nuaimi" },
  manager: { email: "manager@demo.silal.example", name: "Khalid Al Dhaheri" },
  customer: { email: "customer@demo.silal.example", name: "Salem Al Mansoori" },
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}
