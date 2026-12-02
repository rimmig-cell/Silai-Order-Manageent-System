---
description: Add a new App Router page with metadata, Suspense data loading and not-found handling
argument-hint: <route e.g. /payments/[paymentId]> [what it shows]
---

Create the page for route **$ARGUMENTS** following the `nextjs-conventions` skill.

Requirements:

- File under `src/app/(dashboard)/...` matching the route; thin page that delegates to feature code.
- `export const metadata` (or `generateMetadata`).
- Page component is **not async** if it uses `params`/`searchParams`; pass the promise to an
  async child inside `<Suspense fallback={<Skeleton… />}>`. Use `PageProps<'<route>'>`.
- Data comes from `src/features/<f>/queries.ts` — create the query there if missing.
- `notFound()` for missing records; empty state for empty lists.
- Add to `src/config/navigation.ts` only if it is a top-level section.
- Finish by running `npm run typecheck` and `npm run build`.
