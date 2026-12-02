---
description: Run the production build and fix build/prerender errors at the root cause
---

Run `npm run build`. For each error:

1. Read the full message — Next.js 16 errors name the route and a fix
   (e.g. "usePathname() outside <Suspense>", "blocking-route", "uncached data").
2. Check the relevant guide in `node_modules/next/dist/docs/` before changing code.
3. Fix it the way the `nextjs-conventions` skill prescribes (move the access into a
   `<Suspense>` child, add `connection()`/`"use cache"`, pass params promises down).
   Do **not** use `export const instant = false`, `dynamic = "force-dynamic"`, or disable
   `cacheComponents` unless I explicitly approve.
4. Rebuild until green, then run `npm test`.

Summarize each error, its root cause, and the fix.
