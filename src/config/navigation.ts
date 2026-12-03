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
  | "list";

export type NavItem = { href: Route; label: string; icon: NavIcon };

/** Navigation per portal. */
export const PORTAL_NAV: Record<Role, NavItem[]> = {
  admin: [
    { href: "/admin", label: "Overview", icon: "dashboard" },
    { href: "/admin/products", label: "Products", icon: "products" },
    { href: "/admin/customers", label: "Customers", icon: "customers" },
    { href: "/admin/delivery", label: "Delivery", icon: "delivery" },
  ],
  user: [
    { href: "/user", label: "Overview", icon: "dashboard" },
    { href: "/user/products", label: "Products", icon: "products" },
    { href: "/user/leads", label: "Leads", icon: "leads" },
    { href: "/user/customers", label: "Customers", icon: "customers" },
    { href: "/user/quotations", label: "Quotations", icon: "quotations" },
  ],
  manager: [
    { href: "/manager", label: "Overview", icon: "dashboard" },
    { href: "/manager/quotations", label: "Quotations", icon: "quotations" },
    { href: "/manager/orders", label: "Sales orders", icon: "orders" },
    { href: "/manager/payments", label: "Payments", icon: "payments" },
  ],
  customer: [
    { href: "/customer", label: "Chat", icon: "chat" },
    { href: "/customer/quotations", label: "All quotations", icon: "list" },
    { href: "/customer/orders", label: "Orders", icon: "orders" },
  ],
};
