import type { Metadata } from "next";
import { Fraunces, Geist } from "next/font/google";

import "./globals.css";
import { cn } from "@/lib/utils";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });
// Elegant serif for headlines; gives the brand a warm, agricultural feel.
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });

export const metadata: Metadata = {
  title: "Silal Sales-to-Cash",
  description: "Silal sales-to-cash prototype: customers, pricing and quotations",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn("font-sans", geist.variable, fraunces.variable)}>
      <body>{children}</body>
    </html>
  );
}
