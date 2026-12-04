import { LogOut } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { BrandMark } from "@/components/layout/brand-mark";
import { NavLinks } from "@/components/layout/nav-links";
import { Button } from "@/components/ui/button";
import { PORTAL_NAV } from "@/config/navigation";
import { PORTAL_THEME } from "@/config/portals";
import { logoutAction } from "@/features/auth/actions";
import { PORTAL_HOME, ROLE_LABELS, type Role } from "@/features/auth/constants";
import { cn } from "@/lib/utils";
import { requireRole } from "@/server/auth/session";

function Avatar({ name, role }: { name: string; role: Role }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-semibold text-white shadow-sm ring-2 ring-white/20",
        PORTAL_THEME[role].gradient,
      )}
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

/** Desktop: the signed-in person at the foot of the sidebar. */
async function SidebarUser({ role }: { role: Role }) {
  const user = await requireRole(role);
  return (
    <div className="grid gap-3 rounded-2xl bg-white/8 p-3 ring-1 ring-white/10">
      <div className="flex items-center gap-3">
        <Avatar name={user.fullName} role={role} />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold text-white">{user.fullName}</p>
          <p className="truncate text-xs text-white/60">{ROLE_LABELS[user.role]}</p>
        </div>
      </div>
      <form action={logoutAction}>
        <Button
          type="submit"
          variant="outline"
          size="sm"
          className="w-full rounded-xl border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
        >
          <LogOut className="size-3.5" aria-hidden /> Sign out
        </Button>
      </form>
    </div>
  );
}

/** Mobile: compact user menu in the top bar. */
async function MobileUser({ role }: { role: Role }) {
  const user = await requireRole(role);
  return (
    <div className="flex items-center gap-2 text-sm">
      <span
        aria-hidden
        className={cn(
          "flex size-9 items-center justify-center rounded-full bg-gradient-to-br font-semibold text-white shadow-sm",
          PORTAL_THEME[role].gradient,
        )}
      >
        {user.fullName.trim().charAt(0).toUpperCase()}
      </span>
      <form action={logoutAction}>
        <Button type="submit" variant="outline" size="sm" className="rounded-full">
          <LogOut className="size-3.5" aria-hidden />
          <span className="sr-only sm:not-sr-only">Sign out</span>
        </Button>
      </form>
    </div>
  );
}

// Validates the session AND role against the database before any portal page renders.
async function RoleGate({ role, children }: { role: Role; children: React.ReactNode }) {
  await requireRole(role);
  return children;
}

export function PortalShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const theme = PORTAL_THEME[role];
  const items = PORTAL_NAV[role];

  return (
    <div className="relative isolate min-h-screen lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="bg-ink-panel text-ink-foreground sticky top-0 hidden h-screen flex-col justify-between gap-6 border-r border-white/5 p-5 lg:flex">
        <div className="grid gap-7">
          <Link href={PORTAL_HOME[role]} className="flex items-center gap-3 px-1.5 pt-1">
            <BrandMark className="size-10 rounded-xl" />
            <span className="text-lg leading-tight font-semibold tracking-tight">
              Silal
              <span className="text-leaf block text-[0.7rem] font-semibold tracking-[0.2em] uppercase">
                Sales-to-Cash
              </span>
            </span>
          </Link>

          <div className="grid gap-2">
            <p className="px-3.5 text-[0.68rem] font-semibold tracking-[0.18em] text-white/45 uppercase">
              {ROLE_LABELS[role]} portal
            </p>
            <Suspense fallback={null}>
              <NavLinks items={items} variant="sidebar" />
            </Suspense>
          </div>
        </div>

        <Suspense fallback={<div className="h-28 rounded-2xl bg-white/8" aria-hidden />}>
          <SidebarUser role={role} />
        </Suspense>
      </aside>

      <div className="relative min-w-0">
        <div
          aria-hidden
          className="bg-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 [mask-image:linear-gradient(to_bottom,black,transparent)] opacity-60"
        />

        {/* Mobile / tablet top bar */}
        <header className="glass sticky top-0 z-30 border-x-0 border-t-0 border-b lg:hidden">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
            <div className="flex min-w-0 items-center gap-3">
              <Link href={PORTAL_HOME[role]} aria-label="Home" className="shrink-0">
                <BrandMark className="size-9 rounded-xl" />
              </Link>
              <span
                className={cn(
                  "hidden shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-flex",
                  theme.tint,
                  theme.accentText,
                )}
              >
                <theme.icon className="size-3.5" aria-hidden />
                {ROLE_LABELS[role]}
              </span>
            </div>
            <Suspense fallback={<div className="h-9 w-24" aria-hidden />}>
              <MobileUser role={role} />
            </Suspense>
          </div>
          <div className="mx-auto max-w-6xl px-4 pb-3">
            <Suspense fallback={null}>
              <NavLinks items={items} variant="pills" />
            </Suspense>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8 has-[[data-wide]]:max-w-none has-[[data-wide]]:py-5 sm:px-8 has-[[data-wide]]:sm:px-5 lg:py-10">
          <Suspense
            fallback={
              <div className="grid gap-4" role="status" aria-label="Loading">
                <div className="bg-muted h-24 animate-pulse rounded-2xl" />
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="bg-muted h-28 animate-pulse rounded-2xl" />
                  <div className="bg-muted h-28 animate-pulse rounded-2xl" />
                  <div className="bg-muted h-28 animate-pulse rounded-2xl" />
                </div>
              </div>
            }
          >
            <RoleGate role={role}>{children}</RoleGate>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
