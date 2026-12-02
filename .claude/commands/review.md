---
description: Senior Next.js review of the current changes (or given files) against project standards
argument-hint: [files or folder — defaults to recently changed files]
---

Review **$ARGUMENTS** (if empty: the files changed in this session, or ask which files) as a
senior Next.js engineer. Delegate to the `nextjs-reviewer` agent if available.

Check, in priority order:

1. **Correctness & security** — unvalidated input, missing auth/ownership checks in actions,
   server-only data or secrets reaching the client, money as floats, timezone bugs.
2. **Next.js 16 / Cache Components** — request data outside Suspense, async pages awaiting
   params at the top, missing `connection()`/`use cache`, stale data after mutations,
   `middleware.ts` instead of `proxy.ts`, single-arg `revalidateTag`.
3. **Architecture** — file placement and import direction per `CLAUDE.md`; oversized client
   components; logic in pages that belongs in `features/`.
4. **UX & a11y** — labels, error linking, focus, empty/loading/error states, mobile layout.
5. **Tests** — missing coverage for schemas/helpers/new behaviour.

Output a list of findings, most severe first, each with `file:line`, the problem, a concrete
failure scenario, and the fix. Don't pad with praise or style nits already handled by
Prettier/ESLint. Ask before applying fixes.
