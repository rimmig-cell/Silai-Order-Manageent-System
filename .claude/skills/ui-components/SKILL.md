---
name: ui-components
description: UI, styling and accessibility standards — Tailwind v4 design tokens, cn() composition, the existing primitives (Button, Card, Badge, FormField, Skeleton, PageHeader), responsive/mobile-first layout, and a11y requirements. Use when building or restyling any component or page UI.
---

# UI components & styling

## Tokens (defined in `src/app/globals.css`, auto light/dark)

`bg-background` page · `bg-surface` cards/inputs · `bg-muted` subtle fills · `text-foreground`
· `text-muted-foreground` secondary text · `border-border` · `text-brand`/`bg-brand` primary.

Never hard-code hex values or `bg-white`/`text-black` in components — they break dark mode.
Add new tokens to `globals.css` (`:root`, dark media query, and `@theme inline`).

## Primitives (reuse before creating)

| Need                  | Use                                                                             |
| --------------------- | ------------------------------------------------------------------------------- |
| Button                | `<Button variant size>` — variant: primary/secondary/ghost/danger; size: sm/md  |
| Link styled as button | `<Link className={buttonClasses({ variant })}>` (never `<button>` inside `<a>`) |
| Panel                 | `Card`, `CardTitle`, `CardDescription`                                          |
| Status pill           | `Badge tone=...`; order status → `OrderStatusBadge`                             |
| Form control          | `FormField` + `Input`/`Select`/`Textarea` + `{...fieldA11y(id, errors)}`        |
| Loading               | `Skeleton`, `TableSkeleton` as Suspense fallbacks                               |
| Page title row        | `PageHeader title description actions`                                          |

Primitive rules: accept `className` and spread native props (`ComponentProps<"button">`), merge
with `cn()`, no data fetching, no feature imports, no `"use client"` unless truly needed.

## Layout

- Mobile-first: base styles for phones (shop owners use phones), then `sm:`/`md:`/`lg:`.
- Tables: wrap in `overflow-x-auto`; numbers use `tabular-nums` and right-align money.
- Show **empty states** ("No orders yet.") — never render an empty table.

## Accessibility (required)

- Every input has a visible `<label htmlFor>`; errors linked via `aria-describedby`.
- Interactive elements are `<button>`/`<a>` — no clickable `<div>`.
- Visible focus (`focus-visible:ring-2 ring-brand`); never remove outlines without replacement.
- `aria-current="page"` on active nav; `scope="col"` on `<th>`; `alt` on images.
- Colour is never the only signal (badges carry text labels).
- Use `&apos;`/`&quot;` in JSX text (ESLint `react/no-unescaped-entities`).

## Formatting

`formatINR(paise)` for money, `formatDate(iso)` for dates — never `toFixed` or raw `Date` strings.
