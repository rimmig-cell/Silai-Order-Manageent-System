---
name: testing
description: How to write and run tests here — Vitest + Testing Library + jsdom, what to test (schemas, lib helpers, client components), what not to unit test (async Server Components), file naming and patterns. Use when adding tests, fixing failing tests, or when a change needs test coverage.
---

# Testing

Stack: Vitest 5, `@testing-library/react`, `@testing-library/jest-dom` (matchers loaded in
`vitest.setup.ts`), jsdom. Config: `vitest.config.mts` (`@/` alias resolves via tsconfig).

- Co-locate: `foo.ts` → `foo.test.ts` in the same folder. Pattern `src/**/*.test.{ts,tsx}`.
- Run all: `npm test` · one file: `npx vitest run src/lib/utils.test.ts` · watch: `npm run test:watch`.

## What to test

| Target                                                 | How                                                                                              |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `lib/*` helpers                                        | Pure unit tests, table-driven where useful                                                       |
| `features/*/schemas.ts`                                | `safeParse` happy path, each field error, each `.refine` (assert `issues[0].path`)               |
| Client Components                                      | `render` + `screen.getByRole/getByLabelText` + `userEvent`/`fireEvent`; assert visible behaviour |
| Sync Server Components                                 | Can render with Testing Library                                                                  |
| **Async** Server Components, actions with `redirect()` | Not supported by Vitest — cover via schemas/data layer units, and E2E (Playwright) later         |

## Rules

- Query by role/label (what users see), not by class names or test IDs.
- One behaviour per `it`; descriptive names ("rejects advance greater than total").
- No snapshot tests for UI — they rot.
- Don't import `server-only` modules in tests; test the pure pieces they call.
- A bug fix starts with a failing test that reproduces it.
