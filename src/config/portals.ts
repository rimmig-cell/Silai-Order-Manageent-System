import { ClipboardList, Handshake, ShieldCheck, Users, type LucideIcon } from "lucide-react";

import type { Role } from "@/features/auth/constants";

// One shared look for all four portals (navy + green); portals differ by icon and copy only.
const PORTAL_GRADIENT = "from-emerald-500 to-emerald-700";
const PORTAL_TINT = "bg-secondary";
const PORTAL_ACCENT_TEXT = "text-secondary-foreground";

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
    gradient: PORTAL_GRADIENT,
    tint: PORTAL_TINT,
    accentText: PORTAL_ACCENT_TEXT,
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
    gradient: PORTAL_GRADIENT,
    tint: PORTAL_TINT,
    accentText: PORTAL_ACCENT_TEXT,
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
    gradient: PORTAL_GRADIENT,
    tint: PORTAL_TINT,
    accentText: PORTAL_ACCENT_TEXT,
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
    gradient: PORTAL_GRADIENT,
    tint: PORTAL_TINT,
    accentText: PORTAL_ACCENT_TEXT,
  },
};
