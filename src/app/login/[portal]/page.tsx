import { Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BrandMark } from "@/components/layout/brand-mark";
import { Button } from "@/components/ui/button";
import { PORTAL_THEME } from "@/config/portals";
import { demoLoginAction } from "@/features/auth/actions";
import { CustomerPicker } from "@/features/auth/components/customer-picker";
import { LoginForm } from "@/features/auth/components/login-form";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, ROLE_LABELS, isRole } from "@/features/auth/constants";
import { portalSchema } from "@/features/auth/schemas";
import { cn } from "@/lib/utils";
import { isDemoLoginEnabled } from "@/server/auth/customer-login";

export const metadata: Metadata = { title: "Sign in | Silal Sales-to-Cash" };

async function PortalLogin({ params }: { params: Promise<{ portal: string }> }) {
  const { portal } = await params;
  const parsed = portalSchema.safeParse(portal);
  if (!parsed.success || !isRole(parsed.data)) notFound();
  const role = parsed.data;
  const demo = DEMO_ACCOUNTS[role];
  const theme = PORTAL_THEME[role];
  // Customers pick their company from a dropdown while demo mode is on.
  const usePicker = role === "customer" && isDemoLoginEnabled();

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      {/* Themed side panel */}
      <aside className="bg-ink-panel text-ink-foreground relative hidden flex-col justify-between overflow-hidden p-12 lg:flex">
        <Link href="/" className="flex items-center gap-2.5">
          <BrandMark className="size-9 rounded-xl" />
          <span className="font-display text-lg font-semibold">Silal Sales-to-Cash</span>
        </Link>

        <div>
          <span
            className={cn(
              "flex size-16 items-center justify-center rounded-3xl bg-gradient-to-br text-white shadow-xl",
              theme.gradient,
            )}
          >
            <theme.icon className="size-8" aria-hidden />
          </span>
          <p className="text-leaf mt-8 text-sm font-semibold tracking-widest uppercase">
            {theme.tagline}
          </p>
          <h1 className="mt-2 text-4xl leading-tight font-semibold tracking-tight xl:text-5xl">
            {ROLE_LABELS[role]} portal
          </h1>
          <p className="mt-4 max-w-md text-lg text-white/70">{theme.description}</p>
          <ul className="mt-8 grid gap-3">
            {theme.points.map((point) => (
              <li key={point} className="flex items-center gap-3 text-white/90">
                <span className="bg-leaf/20 text-leaf flex size-6 items-center justify-center rounded-full">
                  <Check className="size-3.5" aria-hidden />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-sm text-white/50">Prototype with fictional demo data.</p>
      </aside>

      {/* Form */}
      <main className="bg-glow flex flex-col items-center justify-center gap-6 p-6">
        <Link href="/" className="flex items-center gap-2 lg:hidden">
          <BrandMark className="size-9 rounded-xl" />
          <span className="text-navy text-lg font-semibold tracking-tight">
            Silal Sales-to-Cash
          </span>
        </Link>

        <div className="bg-card shadow-soft w-full max-w-md rounded-2xl border p-8">
          <h2 className="text-navy text-2xl font-semibold tracking-tight">
            {usePicker ? "Who are you?" : "Welcome back"}
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {usePicker
              ? "Choose your company to review your quotations."
              : `Sign in to the ${ROLE_LABELS[role]} portal to continue.`}
          </p>

          {usePicker ? (
            <>
              <div className="mt-6">
                <Suspense fallback={<div className="bg-muted h-32 animate-pulse rounded-2xl" />}>
                  <CustomerPicker />
                </Suspense>
              </div>

              <details className="mt-6 rounded-2xl border p-4 text-sm">
                <summary className="text-muted-foreground cursor-pointer font-medium">
                  Use email and password instead
                </summary>
                <div className="mt-4">
                  <LoginForm portal={role} />
                </div>
              </details>
            </>
          ) : (
            <>
              <div className="mt-6">
                <LoginForm portal={role} />
              </div>

              <div className="mt-6 flex items-center gap-3 text-xs">
                <span className="bg-border h-px flex-1" />
                <span className="text-muted-foreground">or</span>
                <span className="bg-border h-px flex-1" />
              </div>

              <div className={cn("mt-6 grid gap-2 rounded-2xl p-4 text-sm", theme.tint)}>
                <p className={cn("font-semibold", theme.accentText)}>Demo access</p>
                <p className="text-muted-foreground text-xs">
                  {demo.email} · password {DEMO_PASSWORD}
                </p>
                <form action={demoLoginAction}>
                  <input type="hidden" name="portal" value={role} />
                  <Button type="submit" variant="outline" className="bg-card w-full rounded-full">
                    Continue as {demo.name}
                  </Button>
                </form>
              </div>
            </>
          )}
        </div>

        <Link href="/" className="text-muted-foreground hover:text-primary text-sm">
          ← Back to portals
        </Link>
      </main>
    </div>
  );
}

export default function PortalLoginPage(props: PageProps<"/login/[portal]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground p-6 text-sm">Loading…</p>}>
      <PortalLogin params={props.params} />
    </Suspense>
  );
}
