import { Suspense } from "react";

import { PORTAL_THEME } from "@/config/portals";
import { ROLE_LABELS, type Role } from "@/features/auth/constants";
import { cn } from "@/lib/utils";
import { requireRole } from "@/server/auth/session";

async function Banner({ role, summary }: { role: Role; summary: string }) {
  const user = await requireRole(role); // pages re-check the role themselves (defence in depth)
  const theme = PORTAL_THEME[role];
  const firstName = user.fullName.split(" ")[0];
  const today = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Dubai",
  }).format(new Date());

  return (
    <section
      aria-label="Welcome"
      className="bg-ink-panel text-ink-foreground shadow-soft relative overflow-hidden rounded-3xl p-7 sm:p-10"
    >
      {/* Decorative field rings */}
      <span
        aria-hidden
        className={cn(
          "absolute -top-16 -right-10 size-64 rounded-full bg-gradient-to-br opacity-30 blur-3xl",
          theme.gradient,
        )}
      />
      <svg
        aria-hidden
        viewBox="0 0 400 200"
        className="absolute right-0 bottom-0 hidden h-full w-1/2 text-white/[0.07] sm:block"
        preserveAspectRatio="xMaxYMax slice"
      >
        {[60, 100, 140, 180, 220].map((r) => (
          <circle
            key={r}
            cx="400"
            cy="220"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        ))}
      </svg>

      <div className="relative">
        <p className="text-leaf flex items-center gap-2 text-xs font-semibold tracking-[0.18em] uppercase">
          <theme.icon className="size-4" aria-hidden />
          {ROLE_LABELS[role]} portal
          <span className="font-normal tracking-normal text-white/45 normal-case">· {today}</span>
        </p>
        <h1 className="font-display mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
          Welcome, {firstName}
        </h1>
        <p className="mt-3 max-w-2xl text-base text-white/75 sm:text-lg">{summary}</p>
        <p className="mt-5 text-xs text-white/45">
          Signed in as {user.fullName} · {user.email}
        </p>
      </div>
    </section>
  );
}

export function PortalOverview({
  role,
  summary,
  children,
}: {
  role: Role;
  summary: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="grid gap-7">
      <Suspense fallback={<div className="bg-muted h-52 animate-pulse rounded-3xl" />}>
        <Banner role={role} summary={summary} />
      </Suspense>
      {children}
    </div>
  );
}
