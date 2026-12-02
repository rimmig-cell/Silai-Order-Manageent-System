---
description: Add a Zod-validated Server Action (and its form) for a mutation
argument-hint: <feature> <what it does, e.g. "orders record a balance payment">
---

Add a mutation: **$ARGUMENTS**

Follow the `server-actions-forms` skill exactly:

1. Zod schema in `features/<f>/schemas.ts` + tests for each rule in `schemas.test.ts`.
2. Action in `features/<f>/actions.ts`: validate → (auth placeholder) → business checks →
   write → `refresh()`/`updateTag()` → `redirect()` outside try/catch. Return `ActionState`.
3. Form: `useActionState` client component with `FormField` + `fieldA11y`, pending state, or a
   Server Component form if it is a single-field, no-feedback action.
4. Wire it into the relevant page.
5. Run `npm run check` and `npm run build`.
