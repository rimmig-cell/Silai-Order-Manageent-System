---
description: Add meaningful Vitest tests for a file or feature
argument-hint: <file or feature path>
---

Add tests for **$ARGUMENTS** following the `testing` skill.

- Read the code first and list the behaviours worth protecting (happy path, each validation
  rule, edge cases, error paths).
- Co-locate `*.test.ts(x)`; query UI by role/label; no snapshots.
- Async Server Components and `redirect()` flows can't be unit-tested in Vitest — test the
  schemas/helpers they rely on and note the E2E gap.
- Run `npx vitest run <file>` until green, then `npm test`.
