import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { pageHref, pageNumbers, type PageInfo, type SearchParams } from "@/lib/pagination";
import { cn } from "@/lib/utils";

/** What a table needs to build its page links. */
export type PagingContext = { pathname: string; searchParams: SearchParams };

const box =
  "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-lg border px-3 text-sm font-medium";

/**
 * The footer under a table: which rows are shown and links to the other pages. Plain links, so it
 * works without JavaScript and a page can be bookmarked.
 */
export function Pagination({
  info,
  pathname,
  searchParams,
  param = "page",
  label,
  hideWhenSingle = false,
}: PagingContext & {
  info: PageInfo;
  /** URL parameter holding the page number; unique per table on a page. */
  param?: string;
  /** What is being paged, e.g. "Customers". */
  label: string;
  /** For short tables inside documents: show nothing when everything fits on one page. */
  hideWhenSingle?: boolean;
}) {
  const { page, pageCount, from, to, total } = info;
  if (total === 0 || (hideWhenSingle && pageCount === 1)) return null;

  const href = (target: number) => pageHref(pathname, searchParams, param, target) as Route;

  const step = (target: number, text: string, icon: React.ReactNode, enabled: boolean) =>
    enabled ? (
      <Link href={href(target)} scroll={false} className={cn(box, "bg-card hover:bg-accent")}>
        {icon}
        <span className="sr-only sm:not-sr-only">{text}</span>
      </Link>
    ) : (
      <span aria-disabled="true" className={cn(box, "text-muted-foreground opacity-50")}>
        {icon}
        <span className="sr-only sm:not-sr-only">{text}</span>
      </span>
    );

  return (
    <nav
      aria-label={`${label} pagination`}
      className="mt-3 flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-muted-foreground text-sm">
        Showing {from}–{to} of {total}
      </p>
      <ul className="flex flex-wrap items-center gap-1.5">
        <li>
          {step(page - 1, "Previous", <ChevronLeft className="size-4" aria-hidden />, page > 1)}
        </li>
        {pageNumbers(page, pageCount).map((value, index) =>
          value === null ? (
            <li key={`gap-${index}`} aria-hidden className="text-muted-foreground px-1">
              …
            </li>
          ) : (
            <li key={value}>
              <Link
                href={href(value)}
                scroll={false}
                aria-label={`Page ${value}`}
                aria-current={value === page ? "page" : undefined}
                className={cn(
                  box,
                  value === page ? "bg-navy border-navy text-white" : "bg-card hover:bg-accent",
                )}
              >
                {value}
              </Link>
            </li>
          ),
        )}
        <li>
          {step(
            page + 1,
            "Next",
            <ChevronRight className="size-4" aria-hidden />,
            page < pageCount,
          )}
        </li>
      </ul>
    </nav>
  );
}
