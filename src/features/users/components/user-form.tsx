"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { createUserAction } from "@/features/users/actions";
import type { Person } from "@/features/users/queries";
import { MIN_PASSWORD } from "@/features/users/schemas";
import { initialActionState } from "@/types/action-state";

export function UserForm({ managers }: { managers: Person[] }) {
  const [state, formAction, pending] = useActionState(createUserAction, initialActionState);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : {};
  // With a single manager there is nothing to decide, so they start selected.
  const manager = values.managerId ?? (managers.length === 1 ? (managers[0]?.id ?? "") : "");
  const passwordHint = `At least ${MIN_PASSWORD} characters, with a letter and a number.`;

  const field = (name: string, hint?: string) => ({
    ...fieldA11y(name, errors[name]?.[0], hint),
    name,
    defaultValue: values[name] ?? "",
  });

  return (
    <form action={formAction} className="grid max-w-2xl gap-5" noValidate>
      {state.status === "error" && state.message ? (
        <p role="alert" className="text-destructive text-sm">
          {state.message}
        </p>
      ) : null}

      <fieldset className="bg-card shadow-soft grid gap-4 rounded-2xl border p-6 sm:grid-cols-2">
        <legend className="text-primary bg-card -mb-1 px-2 text-sm font-semibold">Person</legend>
        <FormField id="fullName" label="Full name" required error={errors.fullName?.[0]}>
          <Input {...field("fullName")} maxLength={120} autoComplete="off" required />
        </FormField>
        <FormField id="jobTitle" label="Job title" error={errors.jobTitle?.[0]}>
          <Input {...field("jobTitle")} maxLength={80} autoComplete="off" />
        </FormField>
        <FormField id="email" label="Email (used to sign in)" required error={errors.email?.[0]}>
          <Input {...field("email")} type="email" maxLength={200} autoComplete="off" required />
        </FormField>
        <FormField id="phone" label="Phone" required error={errors.phone?.[0]}>
          <Input {...field("phone")} type="tel" maxLength={20} autoComplete="off" required />
        </FormField>
      </fieldset>

      <fieldset className="bg-card shadow-soft grid gap-4 rounded-2xl border p-6 sm:grid-cols-2">
        <legend className="text-primary bg-card -mb-1 px-2 text-sm font-semibold">
          Role and reporting line
        </legend>
        <div className="grid content-start gap-2 text-sm">
          <span className="font-medium">Role</span>
          <p className="bg-muted rounded-lg px-3 py-2">Sales user</p>
        </div>
        <FormField id="managerId" label="Manager" required error={errors.managerId?.[0]}>
          <NativeSelect
            key={manager}
            {...fieldA11y("managerId", errors.managerId?.[0])}
            name="managerId"
            defaultValue={manager}
            required
          >
            <option value="" disabled>
              Select a manager…
            </option>
            {managers.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </fieldset>

      <fieldset className="bg-card shadow-soft grid gap-4 rounded-2xl border p-6 sm:grid-cols-2">
        <legend className="text-primary bg-card -mb-1 px-2 text-sm font-semibold">Password</legend>
        <FormField
          id="password"
          label="Password"
          required
          error={errors.password?.[0]}
          hint={passwordHint}
        >
          <Input
            {...fieldA11y("password", errors.password?.[0], passwordHint)}
            name="password"
            type="password"
            autoComplete="new-password"
            maxLength={100}
            required
          />
        </FormField>
        <FormField
          id="confirmPassword"
          label="Confirm password"
          required
          error={errors.confirmPassword?.[0]}
        >
          <Input
            {...fieldA11y("confirmPassword", errors.confirmPassword?.[0])}
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            maxLength={100}
            required
          />
        </FormField>
      </fieldset>

      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Create user"}
        </Button>
        <Link href="/admin/users" className={buttonVariants({ variant: "outline" })}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
