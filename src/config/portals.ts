import { ClipboardList, Handshake, ShieldCheck, Users, type LucideIcon } from "lucide-react";

import type { Role } from "@/features/auth/constants";

/** Visual identity and copy for each portal (used on the home page, login and dashboards). */
export const PORTAL_THEME: Record<
  Role,
  {
    icon: LucideIcon;
    tagline: string;
    description: string;
    points: string[];
    /** Gradient for icon tiles and card accents. */
    gradient: string;
    /** Soft tinted background for chips and banners. */
    tint: string;
    /** Text colour that reads well on the tint. */
    accentText: string;
  }
> = {
  admin: {
    icon: ShieldCheck,
    tagline: "Run the catalogue",
    description: "Maintain the product catalogue, pricing and customer base.",
    points: [
      "Manage seeds, seedlings and pricing",
      "Manage farmers and customers",
      "Set delivery charges",
    ],
    gradient: "from-emerald-600 to-green-800",
    tint: "bg-emerald-50",
    accentText: "text-emerald-800",
  },
  user: {
    icon: ClipboardList,
    tagline: "Win the order",
    description: "Prepare accurate quotations for farmers in minutes.",
    points: [
      "Browse products and customers",
      "Quote with delivery, 5% VAT and 5-day validity",
      "Submit for manager approval",
    ],
    gradient: "from-lime-500 to-emerald-600",
    tint: "bg-lime-50",
    accentText: "text-lime-900",
  },
  manager: {
    icon: Users,
    tagline: "Make the call",
    description: "Review quotations and sales orders, and verify customer payments.",
    points: [
      "Approve or reject quotations and sales orders",
      "Check margin before you approve",
      "Verify payments and issue receipts",
    ],
    gradient: "from-amber-400 to-orange-500",
    tint: "bg-amber-50",
    accentText: "text-amber-900",
  },
  customer: {
    icon: Handshake,
    tagline: "Confirm your order",
    description: "Review your approved quotations and respond in one click.",
    points: [
      "See your approved quotations in full",
      "Accept or reject with one click",
      "Your response is recorded securely",
    ],
    gradient: "from-teal-500 to-cyan-700",
    tint: "bg-teal-50",
    accentText: "text-teal-900",
  },
};
