import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  Check,
  Layers,
  LockKeyhole,
  Percent,
  Sprout,
  Truck,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { BrandMark } from "@/components/layout/brand-mark";
import { Button, buttonVariants } from "@/components/ui/button";
import { PORTAL_THEME } from "@/config/portals";
import { demoLoginAction } from "@/features/auth/actions";
import { ROLES, ROLE_LABELS } from "@/features/auth/constants";
import { cn } from "@/lib/utils";

const STATS = [
  { value: "4", label: "Role-based portals" },
  { value: "5 days", label: "Quotation validity" },
  { value: "5%", label: "VAT calculated for you" },
  { value: "100%", label: "Server-side pricing" },
];

const STEPS: { title: string; text: string; icon: LucideIcon }[] = [
  {
    title: "Set up the catalogue",
    text: "Admins keep seeds, seedlings, prices, customers and delivery charges up to date.",
    icon: Layers,
  },
  {
    title: "Build a quotation",
    text: "Sales picks a farmer, a delivery method and products. Prices and VAT calculate instantly.",
    icon: Sprout,
  },
  {
    title: "Get it approved",
    text: "Managers review each submission and approve or reject it with a clear comment.",
    icon: BadgeCheck,
  },
  {
    title: "Customer accepts",
    text: "The customer reviews the approved quotation and accepts or rejects it, ready for a sales order.",
    icon: CalendarClock,
  },
];

const FEATURES: { title: string; text: string; icon: LucideIcon }[] = [
  {
    title: "Seed & seedling pricing",
    text: "Cost and selling prices, with a separate with-transport price for seedlings.",
    icon: Sprout,
  },
  {
    title: "Delivery-aware quotes",
    text: "The delivery method picks the right seedling price and adds the delivery charge.",
    icon: Truck,
  },
  {
    title: "Automatic 5% VAT",
    text: "VAT is applied on goods and delivery, rounded correctly to the fils.",
    icon: Percent,
  },
  {
    title: "5-day validity",
    text: "Every quotation carries a valid-until date and is flagged once it expires.",
    icon: CalendarClock,
  },
  {
    title: "Role-based access",
    text: "Admins, users, managers and customers only see and do what their role allows.",
    icon: LockKeyhole,
  },
  {
    title: "Clear approval trail",
    text: "Every decision records who made it, when, and why.",
    icon: BadgeCheck,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-clip">
      {/* Navigation */}
      <div className="glass sticky top-0 z-40 border-x-0 border-t-0 border-b">
        <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark className="size-9 rounded-xl" />
            <span className="text-navy text-lg font-semibold tracking-tight">
              Silal Sales-to-Cash
            </span>
          </Link>
          <nav
            aria-label="Page sections"
            className="hidden items-center gap-7 text-sm font-medium md:flex"
          >
            <a href="#how" className="text-muted-foreground hover:text-primary">
              How it works
            </a>
            <a href="#portals" className="text-muted-foreground hover:text-primary">
              Portals
            </a>
            <a href="#features" className="text-muted-foreground hover:text-primary">
              Features
            </a>
          </nav>
          <a href="#portals" className={cn(buttonVariants({ size: "sm" }), "rounded-full px-4")}>
            Get started
          </a>
        </header>
      </div>

      <main>
        {/* Hero */}
        <section className="bg-glow bg-rows relative">
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pt-10 pb-20 lg:grid-cols-[1.05fr_1fr] lg:pt-16 lg:pb-28">
            <div>
              <p className="motion-safe:animate-rise inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/70 px-3.5 py-1.5 text-sm font-medium text-emerald-900 backdrop-blur">
                <Sprout className="size-4 text-emerald-600" aria-hidden />
                Agri-tech sales prototype
              </p>
              <h1 className="text-navy motion-safe:animate-rise mt-6 text-5xl leading-[1.05] font-semibold tracking-tight [animation-delay:100ms] sm:text-6xl lg:text-7xl">
                From farm quotation to{" "}
                <span className="text-gradient motion-safe:animate-shimmer">cash</span>, beautifully
                simple.
              </h1>
              <p className="text-muted-foreground motion-safe:animate-rise mt-6 max-w-xl text-lg leading-relaxed [animation-delay:200ms]">
                Quote seeds and seedlings with delivery options, automatic VAT and clear validity,
                then send them for approval, all in one connected workflow.
              </p>
              <div className="motion-safe:animate-rise mt-9 flex flex-wrap items-center gap-3 [animation-delay:300ms]">
                <a
                  href="#portals"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "shadow-soft h-12 rounded-full px-7 text-base",
                  )}
                >
                  Explore the portals <ArrowRight className="size-4" aria-hidden />
                </a>
                <a
                  href="#how"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "h-12 rounded-full bg-white/70 px-7 text-base backdrop-blur",
                  )}
                >
                  See how it works
                </a>
              </div>
              <ul className="text-muted-foreground motion-safe:animate-rise mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm [animation-delay:400ms]">
                {["Demo logins included", "Real PostgreSQL data", "Role-secured"].map((item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <Check className="size-4 text-emerald-600" aria-hidden /> {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="shadow-soft ring-navy/10 relative mx-auto aspect-[6/5] w-full max-w-xl overflow-hidden rounded-[2rem] ring-1">
              <Image
                src="/images/seedling.png"
                alt="A young green seedling growing from dark soil in warm morning light"
                fill
                priority
                sizes="(min-width: 1024px) 576px, 100vw"
                className="object-cover object-[60%_50%]"
              />
            </div>
          </div>
        </section>

        {/* Stats */}
        <section aria-label="Highlights" className="mx-auto -mt-8 max-w-7xl px-5">
          <dl className="glass shadow-soft grid grid-cols-2 gap-6 rounded-3xl p-6 sm:p-8 lg:grid-cols-4">
            {STATS.map((stat) => (
              <div key={stat.label} className="text-center">
                <dd className="font-display text-primary text-3xl font-semibold sm:text-4xl">
                  {stat.value}
                </dd>
                <dt className="text-muted-foreground mt-1 text-sm">{stat.label}</dt>
              </div>
            ))}
          </dl>
        </section>

        {/* How it works */}
        <section
          id="how"
          aria-labelledby="how-heading"
          className="mx-auto max-w-7xl scroll-mt-8 px-5 py-24"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold tracking-widest text-emerald-700 uppercase">
              The workflow
            </p>
            <h2 id="how-heading" className="font-display mt-3 text-4xl font-semibold sm:text-5xl">
              Four steps, one smooth flow
            </h2>
          </div>
          <ol className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className="group bg-card shadow-soft relative rounded-3xl border p-6 transition-transform hover:-translate-y-1"
              >
                <span className="font-display absolute top-5 right-6 text-5xl font-semibold text-emerald-900/10">
                  {index + 1}
                </span>
                <span className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white">
                  <step.icon className="size-6" aria-hidden />
                </span>
                <h3 className="mt-5 text-lg font-semibold">{step.title}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Portals */}
        <section
          id="portals"
          aria-labelledby="portals-heading"
          className="bg-ink-panel text-ink-foreground scroll-mt-4"
        >
          <div className="mx-auto max-w-7xl px-5 py-24">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-leaf text-sm font-semibold tracking-widest uppercase">
                Choose your portal
              </p>
              <h2
                id="portals-heading"
                className="font-display mt-3 text-4xl font-semibold sm:text-5xl"
              >
                One platform, four experiences
              </h2>
              <p className="mt-4 text-white/70">
                Sign in with your account, or jump straight in with a one-click demo login.
              </p>
            </div>

            <div className="mt-14 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
              {ROLES.map((role) => {
                const theme = PORTAL_THEME[role];
                return (
                  <article
                    key={role}
                    className="group text-foreground bg-card shadow-soft relative flex flex-col overflow-hidden rounded-3xl p-7 transition-transform duration-300 hover:-translate-y-2"
                  >
                    <div
                      className={cn(
                        "absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r",
                        theme.gradient,
                      )}
                    />
                    <span
                      className={cn(
                        "flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg",
                        theme.gradient,
                      )}
                    >
                      <theme.icon className="size-7" aria-hidden />
                    </span>
                    <p
                      className={cn(
                        "mt-5 text-xs font-semibold tracking-widest uppercase",
                        theme.accentText,
                      )}
                    >
                      {theme.tagline}
                    </p>
                    <h3 className="font-display mt-1 text-3xl font-semibold">
                      {ROLE_LABELS[role]} portal
                    </h3>
                    <p className="text-muted-foreground mt-2 text-sm">{theme.description}</p>
                    <ul className="mt-5 grid gap-2.5 text-sm">
                      {theme.points.map((point) => (
                        <li key={point} className="flex gap-2.5">
                          <span
                            className={cn(
                              "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
                              theme.tint,
                              theme.accentText,
                            )}
                          >
                            <Check className="size-3" aria-hidden />
                          </span>
                          {point}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-8 grid gap-2.5 pt-2">
                      <Link
                        href={`/login/${role}`}
                        className={cn(buttonVariants({ size: "lg" }), "h-11 w-full rounded-full")}
                      >
                        Sign in
                      </Link>
                      <form action={demoLoginAction}>
                        <input type="hidden" name="portal" value={role} />
                        <Button
                          type="submit"
                          variant="outline"
                          size="lg"
                          className="h-11 w-full rounded-full"
                        >
                          Demo login
                        </Button>
                      </form>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Features */}
        <section
          id="features"
          aria-labelledby="features-heading"
          className="mx-auto max-w-7xl scroll-mt-8 px-5 py-24"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold tracking-widest text-emerald-700 uppercase">
              Built for the field
            </p>
            <h2
              id="features-heading"
              className="font-display mt-3 text-4xl font-semibold sm:text-5xl"
            >
              Everything a quotation needs
            </h2>
          </div>
          <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <li
                key={feature.title}
                className="bg-card hover:border-primary/30 flex gap-4 rounded-2xl border p-5 transition-colors"
              >
                <span className="bg-secondary text-secondary-foreground flex size-11 shrink-0 items-center justify-center rounded-xl">
                  <feature.icon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="font-semibold">{feature.title}</h3>
                  <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
                    {feature.text}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Call to action */}
        <section className="mx-auto max-w-7xl px-5 pb-24">
          <div className="bg-ink-panel text-ink-foreground relative overflow-hidden rounded-[2rem] px-8 py-14 text-center sm:px-16">
            <h2 className="font-display mx-auto max-w-2xl text-3xl font-semibold sm:text-4xl">
              See it in action in under a minute
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-white/70">
              Open a portal with the demo login and follow a quotation from draft to decision.
            </p>
            <a
              href="#portals"
              className={cn(
                buttonVariants({ size: "lg" }),
                "bg-leaf text-ink hover:bg-leaf/90 mt-8 h-12 rounded-full px-8 text-base",
              )}
            >
              Try a demo login <ArrowRight className="size-4" aria-hidden />
            </a>
          </div>
        </section>
      </main>

      <footer className="bg-ink-panel text-ink-foreground">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <BrandMark className="size-9 rounded-xl" />
              <span className="font-display text-lg font-semibold">Silal Sales-to-Cash</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm text-white/65">
              A connected sales-to-cash workflow for agri-food: from farm quotation to approved
              order to payment.
            </p>
          </div>
          <div>
            <p className="text-leaf text-xs font-semibold tracking-widest uppercase">Explore</p>
            <ul className="mt-4 grid gap-2.5 text-sm text-white/75">
              <li>
                <a href="#how" className="hover:text-white">
                  How it works
                </a>
              </li>
              <li>
                <a href="#portals" className="hover:text-white">
                  Portals
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-white">
                  Features
                </a>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-leaf text-xs font-semibold tracking-widest uppercase">Portals</p>
            <ul className="mt-4 grid gap-2.5 text-sm text-white/75">
              {ROLES.map((role) => (
                <li key={role}>
                  <Link href={`/login/${role}`} className="hover:text-white">
                    {ROLE_LABELS[role]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-leaf text-xs font-semibold tracking-widest uppercase">Prototype</p>
            <p className="mt-4 text-sm text-white/65">
              Fictional demo data. Silal-inspired; not an official Silal product.
            </p>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-white/45">
          Prototype with fictional demo data. Silal-inspired; not an official Silal product.
        </div>
      </footer>
    </div>
  );
}
