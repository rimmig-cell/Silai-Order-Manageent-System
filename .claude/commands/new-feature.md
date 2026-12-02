---
description: Scaffold a complete feature module (schemas, queries, actions, components, routes, tests)
argument-hint: <feature-name> [short description]
---

Build a new feature module: **$ARGUMENTS**

Use the `new-feature`, `server-actions-forms`, `nextjs-conventions`, `ui-components` and
`silai-domain` skills. Mirror the structure of `src/features/orders/`.

Before writing code, state in 3–6 bullets: the data model, the routes you will add, and any
assumption you are making about the business rules. If a rule is genuinely ambiguous (e.g. who
can see what, how money is split), ask instead of guessing.

Then implement every step of the recipe, add the nav entry, write tests for schemas/helpers,
and finish with `/check` (run `npm run check` and `npm run build`) until both are green.
