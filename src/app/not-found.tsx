import { Sprout } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <main className="bg-glow flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <span className="flex size-16 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-lg">
        <Sprout className="size-8" aria-hidden />
      </span>
      <p className="text-primary text-sm font-semibold tracking-widest uppercase">Error 404</p>
      <h1 className="font-display text-4xl font-semibold sm:text-5xl">Page not found</h1>
      <p className="text-muted-foreground max-w-md">
        We couldn&apos;t find what you were looking for. It may have been moved, or the link may be
        wrong.
      </p>
      <Link href="/" className={cn(buttonVariants({ size: "lg" }), "mt-2 h-11 rounded-full px-7")}>
        Back to home
      </Link>
    </main>
  );
}
