@AGENTS.md

# Silai Order Management System

Order management for a tailoring (silai) shop: customers, measurements, stitching orders,
trials, deliveries and payments. Act as a **senior Next.js engineer**: small, typed, tested,
accessible changes that follow the conventions below. When unsure about a Next.js API, read
`node_modules/next/dist/docs/` first. This is Next.js 16 and differs from older versions.

## Stack

- Next.js 16 (App Router, Turbopack, **Cache Components + Partial Prefetching on**, typed routes)
- React 19, TypeScript strict, Tailwind CSS v4 (tokens in `src/app/globals.css`)
- Zod v4 for all validation, Vitest + Testing Library for tests, ESLint 9 flat config, Prettier
- Data: temporary in-memory store at `src/server/db/store.ts` (resets on restart) — no DB yet

## Commands

| Task                   | Command                                                  |
| ---------------------- | -------------------------------------------------------- |
| Dev server             | `npm run dev`                                            |
| Full quality gate      | `npm run check` (typecheck + lint + format:check + test) |
| Production build       | `npm run build` — run before saying a change is done     |
| Single test file       | `npx vitest run src/path/file.test.ts`                   |
| Regenerate route types | `npx next typegen`                                       |

Windows + PowerShell: chain with `;` not `&&`. Git is **not installed** on this machine yet.

## Folder structure

```
src/
  app/                    Routing ONLY: page/layout/loading/error/route files. Thin.
    (dashboard)/          Route group sharing the sidebar layout
    api/                  Route Handlers (webhooks, health). Prefer Server Actions for mutations.
  features/<feature>/     Everything for one domain area
    constants.ts          Enums as `as const` arrays + label maps
    types.ts              Domain types
    schemas.ts            Zod schemas (+ schemas.test.ts)
    queries.ts            Server-only reads ("server-only" import + `await connection()`)
    actions.ts            "use server" mutations
    components/           Feature UI
  components/ui/          Generic, dumb, reusable primitives (no feature imports)
  components/layout/      App shell (sidebar, header)
  config/                 Site + navigation config
  lib/                    Pure helpers (framework-agnostic, unit tested)
  server/                 Server-only infrastructure (db client, auth, external APIs)
  types/                  Cross-feature shared types
```

Import rules: `app → features → components/ui, lib`. `components/ui` never imports from
`features`. Nothing client-side imports `server/` or `queries.ts`. Always use the `@/` alias.

## Non-negotiable rules

1. **Server Components by default.** Add `"use client"` only for state, effects, event handlers
   or browser APIs. Push it to the smallest leaf. Pass only the fields a client needs as props.
2. **Cache Components rules** (build fails otherwise):
   - Any read of request data (`params`, `searchParams`, `cookies()`, `headers()`,
     `usePathname()`, `useSearchParams()`) or uncached data must be inside `<Suspense>`.
   - Pages that take `params`/`searchParams` stay **non-async**; pass the promise to a child
     inside `<Suspense>` and `await` it there.
   - Live data: `await connection()` in the query. Shared/slow data: `"use cache"` +
     `cacheLife()` + `cacheTag()`; invalidate with `updateTag()` in actions.
   - `revalidateTag(tag)` requires a 2nd arg (`'max'`). Use `refresh()` to refresh the client router.
3. **Async request APIs only**: `await params`, `await searchParams`, `await cookies()`.
4. **`proxy.ts`, not `middleware.ts`** (renamed in Next 16). Proxy is for optimistic checks only.
5. **Every Server Action**: validate input with Zod `safeParse`, (once auth exists) check the
   session + permission, return `ActionState` (`src/types/action-state.ts`) for form errors,
   call `redirect()` outside try/catch.
6. **Money is integer paise** (`totalAmountPaise`). Convert at the edge (schema transform /
   `formatINR`). Never use floats for money. Dates are ISO `YYYY-MM-DD` strings, displayed in
   `Asia/Kolkata` via `formatDate`.
7. **Styling**: Tailwind utilities with tokens (`bg-surface`, `text-brand`, `border-border`,
   `text-muted-foreground`). No hard-coded hex in components. Compose classes with `cn()`.
8. **Accessibility**: real `<label htmlFor>`, `aria-invalid` + `aria-describedby` on errors
   (use `FormField` + `fieldA11y`), `scope="col"` on table headers, visible focus rings,
   `aria-current` on active nav. Forms must work without JS where possible.
9. **Types**: no `any`, no non-null `!` assertions to silence errors, use `PageProps<'/route'>`
   and `LayoutProps` helpers, `Route` type for hrefs (typed routes are on).
10. **Secrets** live in `.env.local` (git-ignored). Only `NEXT_PUBLIC_*` reaches the browser.
    Document every new variable in `.env.example`.

## Definition of done

- `npm run check` and `npm run build` both pass with no new warnings.
- New logic in `lib/` or `schemas.ts` has a Vitest test.
- New page has `metadata`, a loading fallback via `<Suspense>`, and handles not-found.
- No `console.log` left behind; no TODO without a reason.

## Known gotchas

- `notFound()` inside a streamed Suspense boundary renders the not-found UI but the HTTP status
  stays 200 (the shell was already sent). Acceptable; don't "fix" by removing Suspense.
- The in-memory store is per-process: data resets on restart and isn't shared across instances.
- `AGENTS.md` is regenerated by `next dev`; keep project rules in this file instead.
