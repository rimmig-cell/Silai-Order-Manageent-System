---
name: nextjs-conventions
description: Senior-level Next.js 16 App Router conventions for this repo — Server vs Client Components, Cache Components/Suspense rules, async params, proxy.ts, metadata, error/not-found handling, file placement. Use before writing or reviewing any page, layout, route handler, or component.
---

# Next.js 16 conventions (Silai OMS)

This is Next.js **16** with `cacheComponents: true`, `partialPrefetching: true`, `typedRoutes: true`.
APIs differ from older versions — when in doubt, read `node_modules/next/dist/docs/01-app/`.

## Where code goes

| You are writing…         | Put it in                                               |
| ------------------------ | ------------------------------------------------------- |
| A URL (page/layout)      | `src/app/(dashboard)/<segment>/page.tsx` — keep it thin |
| Domain read              | `src/features/<f>/queries.ts` (`import "server-only"`)  |
| Domain write             | `src/features/<f>/actions.ts` (`"use server"`)          |
| Validation               | `src/features/<f>/schemas.ts` (Zod v4) + test           |
| Feature UI               | `src/features/<f>/components/`                          |
| Generic UI primitive     | `src/components/ui/` (no feature imports)               |
| Pure helper              | `src/lib/` + test                                       |
| DB/auth/3rd-party client | `src/server/` (`import "server-only"`)                  |

## Server vs Client

- Default to **Server Components**. Add `"use client"` only for `useState`/`useEffect`/
  `useActionState`/event handlers/browser APIs.
- Put `"use client"` on the **smallest leaf**. A server parent can render a client child and
  pass server-rendered children through `children`.
- Props crossing to the client must be serializable and **minimal** — map DB records to the
  fields the UI needs (prevents leaking data).
- Never import `queries.ts`, `src/server/**` or secrets into a client file. `server-only` will
  fail the build if you do — that is intended.

## Cache Components rules (build fails if broken)

1. Request-time data must be inside `<Suspense>`: `params`, `searchParams`, `cookies()`,
   `headers()`, `connection()`, and client hooks `usePathname()`/`useSearchParams()`.
2. Pages with dynamic params stay **non-async** and hand the promise down:

   ```tsx
   export default function Page(props: PageProps<"/orders/[orderId]">) {
     return (
       <Suspense fallback={<Skeleton className="h-80" />}>
         <OrderDetail params={props.params} />
       </Suspense>
     );
   }
   async function OrderDetail({ params }: Pick<PageProps<"/orders/[orderId]">, "params">) {
     const { orderId } = await params;
     const order = await getOrder(orderId);
     if (!order) notFound();
     // ...
   }
   ```

3. Fresh-every-request data → `await connection()` at the top of the query.
   Shared/slow data → `"use cache"` + `cacheLife('hours')` + `cacheTag('orders')`,
   then `updateTag('orders')` inside the Server Action that mutates it.
4. `revalidateTag(tag, 'max')` — the 2nd argument is required in v16.
5. `Date.now()`, `Math.random()`, `crypto.randomUUID()` in render need `connection()` first or
   `"use cache"`. In Server Actions they are fine.
6. Keep static UI (headers, nav, buttons) **outside** Suspense so it lands in the static shell.
7. Fetch independent data in parallel with `Promise.all` — no waterfalls.

## Routing & files

- Middleware is now **`src/proxy.ts`** exporting `proxy()`. Use only for optimistic redirects
  and headers, never as the only auth check.
- Static redirects go in `next.config.ts → redirects()`, not in a page.
- Every route segment that loads data: Suspense fallback (skeleton) + `error.tsx` reachable
  above it. `error.tsx` is a Client Component receiving `{ error, retry }` (`retry` is the v16 API).
- Use `notFound()` for missing records; root `src/app/not-found.tsx` renders it.
- Use `PageProps<'/path'>` / `LayoutProps<'/path'>` global helpers (run `npx next typegen` if
  types are missing). Hrefs are type-checked (`Route`); use `{ pathname, query }` objects for
  query strings.
- Every page exports `metadata` (or `generateMetadata`). Root layout sets a title template.

## Images, fonts, links

- `next/image` with explicit `width`/`height` (or `fill` + sized parent) and meaningful `alt`.
- Fonts only through `next/font` (already set up in root layout).
- `next/link` for internal navigation; never `<a href>` for internal routes.

## Before you finish

Run `npm run check` then `npm run build`. A green build is the only proof that Cache
Components rules are satisfied.
