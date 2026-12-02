---
name: server-actions-forms
description: The standard pattern for mutations and forms in this repo — Zod-validated Server Actions returning ActionState, useActionState client forms with accessible field errors, redirect/refresh/updateTag after writes, and security checks. Use whenever creating or changing a form, Server Action, or anything that writes data.
---

# Server Actions & forms

Reference implementations: `src/features/orders/actions.ts`,
`src/features/orders/components/new-order-form.tsx`, `src/features/customers/actions.ts`.

## Action template

```ts
"use server";

import { z } from "zod";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/types/action-state";
import { createThingSchema } from "./schemas";

export async function createThingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  // 1. AuthN/AuthZ (once auth exists) — actions are public POST endpoints.
  // const session = await verifySession(); if (!session) return { status: "error", message: "Unauthorized" };

  // 2. Validate. Never trust FormData.
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = createThingSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values: raw, // repopulate the form
    };
  }

  // 3. Business rules that need data (uniqueness, ownership, existence).
  // 4. Write via the data layer.
  // 5. Invalidate: updateTag("things") if reads use "use cache"; otherwise refresh().
  // 6. redirect() LAST and OUTSIDE try/catch (it throws by design).
  redirect("/things");
}
```

Rules:

- Return expected errors as `ActionState`; **throw** only for truly unexpected failures
  (they hit `error.tsx`). Never return raw exception messages or stack traces to the client.
- Validate IDs from hidden inputs too — the client can change them. Check ownership.
- Money: the schema converts rupees → integer paise. Never store floats.
- Keep actions in `features/<f>/actions.ts`; don't inline `"use server"` in Client Components.

## Schema template (Zod v4)

```ts
export const createThingSchema = z.object({
  name: z.string().trim().min(2, { error: "Enter a name" }),
  amount: z.coerce
    .number({ error: "Enter an amount" })
    .min(0)
    .transform((r) => Math.round(r * 100)),
  date: z.iso.date({ error: "Pick a date" }),
  notes: z
    .string()
    .trim()
    .max(500)
    .transform((v) => (v === "" ? undefined : v)),
});
```

Zod v4 notes: use `{ error: "..." }` (not `message`), `z.iso.date()`, `z.flattenError(err)`,
`z.enum(CONST_ARRAY)`. Cross-field checks via `.refine(fn, { error, path: ["field"] })`.
Every schema gets a `schemas.test.ts` covering happy path + each refine.

## Client form template

```tsx
"use client";
const [state, formAction, pending] = useActionState(createThingAction, initialActionState);
const err = state.fieldErrors ?? {};
const v = state.values ?? {};

<form action={formAction} noValidate>
  <FormField id="name" label="Name" errors={err.name}>
    <Input {...fieldA11y("name", err.name)} defaultValue={v.name} />
  </FormField>
  <Button type="submit" disabled={pending}>
    {pending ? "Saving…" : "Save"}
  </Button>
</form>;
```

- Use uncontrolled inputs + `defaultValue`; avoid mirroring every field in `useState`.
- Always show a pending state and disable submit while pending.
- Use `aria-live="polite"` for success messages; errors use `role="alert"` (FormField does this).
- Simple one-field forms (e.g. status change) can be **Server Component** forms with
  `action={serverAction}` — they work without JavaScript.
