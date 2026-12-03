// Pagination arithmetic shared by every table. Pages are numbered from 1 and live in the URL.

export const PAGE_SIZE = 10;

export type SearchParams = Record<string, string | string[] | undefined>;

export type PageInfo = {
  page: number;
  pageCount: number;
  pageSize: number;
  total: number;
  /** Rows to skip before this page. */
  offset: number;
  /** 1-based positions of the first and last row shown (0 when there are none). */
  from: number;
  to: number;
};

export type Paged<T> = { items: T[]; info: PageInfo };

/** A page number from the URL; anything missing or nonsensical means page 1. */
export function parsePage(value: string | string[] | undefined): number {
  if (typeof value !== "string" || !/^\d{1,9}$/.test(value)) return 1;
  return Math.max(1, Number(value));
}

/** Describes one page of `total` rows. A page past the end becomes the last page. */
export function pageInfo(total: number, requested: number, pageSize = PAGE_SIZE): PageInfo {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, requested), pageCount);
  const offset = (page - 1) * pageSize;
  return {
    page,
    pageCount,
    pageSize,
    total,
    offset,
    from: total === 0 ? 0 : offset + 1,
    to: Math.min(offset + pageSize, total),
  };
}

/** One page of rows that are already in memory. */
export function paginate<T>(rows: T[], requested: number, pageSize = PAGE_SIZE): Paged<T> {
  const info = pageInfo(rows.length, requested, pageSize);
  return { items: rows.slice(info.offset, info.offset + pageSize), info };
}

/** Page links to offer: first, last and the neighbours of the current page; null marks a gap. */
export function pageNumbers(page: number, pageCount: number): (number | null)[] {
  const wanted = [...new Set([1, page - 1, page, page + 1, pageCount])]
    .filter((value) => value >= 1 && value <= pageCount)
    .sort((a, b) => a - b);
  return wanted.flatMap((value, index) => {
    const previous = wanted[index - 1] ?? 0;
    if (value - previous === 2) return [value - 1, value];
    return value - previous > 2 ? [null, value] : [value];
  });
}

/** The current URL with one page parameter changed; other parameters are kept. */
export function pageHref(
  pathname: string,
  searchParams: SearchParams,
  param: string,
  page: number,
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (key !== param && typeof value === "string") query.set(key, value);
  }
  if (page > 1) query.set(param, String(page));
  const text = query.toString();
  return text ? `${pathname}?${text}` : pathname;
}
