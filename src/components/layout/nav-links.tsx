"use client";

import {
  UserCog,
  ChartColumn,
  ClipboardList,
  FileText,
  LayoutDashboard,
  List,
  MessageCircle,
  Package,
  ShoppingBag,
  Truck,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import type { NavIcon, NavItem } from "@/config/navigation";
import { cn } from "@/lib/utils";

const ICONS: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutDashboard,
  products: Package,
  customers: Users,
  delivery: Truck,
  quotations: FileText,
  orders: ShoppingBag,
  payments: Wallet,
  chat: MessageCircle,
  leads: UserPlus,
  reports: ChartColumn,
  users: UserCog,
  list: List,
};

/**
 * Portal navigation. `sidebar` is the vertical desktop menu on the dark panel;
 * `pills` is the compact horizontal menu used on small screens.
 */
export function NavLinks({
  items,
  variant = "pills",
}: {
  items: NavItem[];
  variant?: "sidebar" | "pills";
}) {
  const pathname = usePathname();
  const sidebar = variant === "sidebar";

  return (
    <nav
      aria-label="Main"
      className={cn(sidebar ? "grid gap-1" : "flex gap-1 overflow-x-auto text-sm")}
    >
      {items.map((item, index) => {
        // The first item is the portal's overview, so it only matches exactly.
        const active =
          index === 0
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = ICONS[item.icon] ?? ClipboardList;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex items-center gap-3 font-medium whitespace-nowrap outline-offset-2 transition-colors",
              sidebar ? "rounded-lg px-3.5 py-2.5 text-sm" : "rounded-full px-3.5 py-1.5",
              sidebar
                ? active
                  ? "bg-white/10 text-white"
                  : "text-white/65 hover:bg-white/6 hover:text-white"
                : active
                  ? "bg-navy text-white shadow-sm"
                  : "text-muted-foreground hover:bg-secondary hover:text-secondary-foreground",
            )}
          >
            {sidebar && active ? (
              <span aria-hidden className="bg-leaf absolute inset-y-2 left-0 w-1 rounded-r-full" />
            ) : null}
            <Icon
              className={cn("size-[1.05rem] shrink-0", sidebar && active && "text-leaf")}
              aria-hidden
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
