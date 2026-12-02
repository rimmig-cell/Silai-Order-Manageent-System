---
description: Create a reusable, accessible, typed component in the right folder
argument-hint: <ComponentName> [purpose] [ui|feature:<name>]
---

Create component: **$ARGUMENTS**

Follow the `ui-components` skill.

- Decide placement: generic & feature-agnostic → `src/components/ui/`; otherwise
  `src/features/<f>/components/`. File name kebab-case, export PascalCase named export.
- Server Component unless it needs state/effects/handlers; if client, keep it a small leaf.
- Props typed explicitly; extend `ComponentProps<"element">` and accept `className` for primitives.
- Use design tokens + `cn()`; handle empty/loading/error states where relevant; meet the a11y list.
- If it has logic or interaction, add a co-located `*.test.tsx` using Testing Library roles.
- Run `npm run typecheck` and `npm run lint`.
