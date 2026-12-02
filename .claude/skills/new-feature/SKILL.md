---
name: new-feature
description: Step-by-step recipe to add a new domain feature module (e.g. payments, staff/karigar, invoices, deliveries) end-to-end — constants, types, Zod schemas with tests, server-only queries, Server Actions, components, routes, nav entry. Use when the user asks to build a new module/section/screen of the app.
---

# Adding a feature module

Mirror `src/features/orders/` exactly. For a feature called `<f>` (kebab-case, plural noun):

1. **constants.ts** — status/type enums as `as const` arrays + `*_LABELS` records.
2. **types.ts** — domain types. Money in `*Paise: number`, dates as ISO `string`.
3. **schemas.ts** — Zod v4 input schemas; export `z.infer` types.
   **schemas.test.ts** — happy path + every refine/edge case. (See `server-actions-forms` skill.)
4. **Data store** — add a collection + seed rows to `src/server/db/store.ts`
   (or the real DB schema once one exists).
5. **queries.ts** — `import "server-only"`; each read `await connection()` (or `"use cache"` +
   `cacheTag`). Return view-ready shapes (joins done here, not in components).
6. **actions.ts** — `"use server"`; follow the action template exactly.
7. **components/** — tables/cards as Server Components; forms as small Client Components.
   Reuse `components/ui/*` primitives; add a new primitive there only if it is generic.
8. **Routes** — `src/app/(dashboard)/<f>/page.tsx` (+ `[id]/page.tsx`, `new/page.tsx`).
   Thin pages: metadata + `PageHeader` + `<Suspense fallback={skeleton}>` around data.
9. **Navigation** — add the entry to `src/config/navigation.ts`.
10. **Verify** — `npm run check` then `npm run build`. Fix every error; don't suppress.

Checklist before reporting done:

- [ ] No client file imports `queries.ts` or `src/server/**`
- [ ] All request-time reads are under Suspense; build is green
- [ ] Empty states, not-found, and error states handled
- [ ] Forms accessible (labels, `fieldA11y`, pending state)
- [ ] Tests added and passing
