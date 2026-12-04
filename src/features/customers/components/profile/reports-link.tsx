import { ArrowRight, ChartColumn } from "lucide-react";
import Link from "next/link";

/** The way from a customer's overview to their figures and charts. */
export function ReportsLink({ customerId }: { customerId: string }) {
  return (
    <Link
      href={`/user/reports?customer=${customerId}`}
      className="bg-ink-panel shadow-soft focus-visible:ring-ring/50 group flex items-center gap-4 rounded-2xl p-5 text-white transition-transform focus-visible:ring-3 focus-visible:outline-none motion-safe:hover:-translate-y-0.5"
    >
      <span
        aria-hidden
        className="bg-primary flex size-12 shrink-0 items-center justify-center rounded-xl"
      >
        <ChartColumn className="size-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold">Reports &amp; dashboard</span>
        <span className="block text-sm text-white/75">
          Spend, deal stages and product mix for this customer
        </span>
      </span>
      <ArrowRight
        className="size-5 shrink-0 transition-transform motion-safe:group-hover:translate-x-1"
        aria-hidden
      />
    </Link>
  );
}
