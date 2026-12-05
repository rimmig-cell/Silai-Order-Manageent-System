import type { Route } from "next";

import type { Role } from "@/features/auth/constants";

/** Icon names (strings, so they can be passed to the client NavLinks component). */
export type NavIcon =
  | "dashboard"
  | "products"
  | "customers"
  | "delivery"
  | "quotations"
  | "orders"
  | "payments"
  | "chat"
  | "leads"
  | "reports"
  | "users"
  | "list";

export type NavItem = { href: Route; label: string; icon: NavIcon };

/** Navigation per portal. */
export const PORTAL_NAV: Record<Role, NavItem[]> = {
  admin: [
    { href: "/admin", label: "Overview", icon: "dashboard" },
    { href: "/admin/users", label: "Users", icon: "users" },
    { href: "/admin/deals", label: "Deals", icon: "quotations" },
    { href: "/admin/products", label: "Products", icon: "products" },
    { href: "/admin/customers", label: "Customers", icon: "customers" },
    { href: "/admin/delivery", label: "Delivery", icon: "delivery" },
  ],
  user: [
    { href: "/user", label: "Overview", icon: "dashboard" },
    { href: "/user/leads", label: "Leads", icon: "leads" },
    { href: "/user/customers", label: "Customers", icon: "customers" },
    { href: "/user/quotations", label: "Deals", icon: "quotations" },
    { href: "/user/products", label: "Products", icon: "products" },
    { href: "/user/reports", label: "Reports & dashboard", icon: "reports" },
  ],
  manager: [
    { href: "/manager", label: "Overview", icon: "dashboard" },
    { href: "/manager/quotations", label: "Deals", icon: "quotations" },
    { href: "/manager/orders", label: "Sales orders", icon: "orders" },
    { href: "/manager/payments", label: "Payments", icon: "payments" },
  ],
  customer: [{ href: "/customer", label: "Chat", icon: "chat" }],
};
