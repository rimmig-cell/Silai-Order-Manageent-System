---
description: Run the full quality gate (typecheck, lint, format, tests, production build) and fix what fails
---

Run the project quality gate and get it green.

1. Run `npm run check` (typecheck + lint + format:check + tests).
2. Run `npm run build` (catches Cache Components / prerender errors the typechecker can't).
3. For each failure: find the root cause and fix it properly. Do **not** add `eslint-disable`,
   `@ts-ignore`, `any`, `--legacy-peer-deps`, or delete tests to make things pass.
   For formatting-only failures run `npm run format`.
4. Re-run until both commands pass.
5. Report: what failed, the root cause, what you changed (with file links), and final status.
   If something can't be fixed without a product decision, stop and say so.
