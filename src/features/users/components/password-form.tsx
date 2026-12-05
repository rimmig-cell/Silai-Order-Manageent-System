"use client";

import type { Route } from "next";
import Link from "next/link";
import { useActionState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { changePasswordAction } from "@/features/users/actions";
import { PasswordFields } from "@/features/users/components/password-fields";
import { initialActionState } from "@/types/action-state";

export function PasswordForm({ userId }: { userId: string }) {
  const [state, formAction, pending] = useActionState(
    changePasswordAction.bind(null, userId),
    initialActionState,
  );
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};

  return (
    <form action={formAction} className="grid max-w-2xl gap-5" noValidate>
      {state.status === "error" && state.message ? (
        <p role="alert" className="text-destructive text-sm">
          {state.message}
        </p>
      ) : null}
      {state.status === "saved" ? (
        <p
          role="status"
          className="bg-accent text-primary rounded-lg px-4 py-3 text-sm font-medium"
        >
          Password changed. The person has been signed out and must use the new password.
        </p>
      ) : null}
      <fieldset className="bg-card shadow-soft grid gap-4 rounded-2xl border p-6 sm:grid-cols-2">
        <legend className="text-primary bg-card -mb-1 px-2 text-sm font-semibold">
          New password
        </legend>
        <PasswordFields errors={errors} label="New password" />
      </fieldset>
      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Change password"}
        </Button>
        <Link
          href={`/admin/users/${userId}` as Route}
          className={buttonVariants({ variant: "outline" })}
        >
          Back to user
        </Link>
      </div>
    </form>
  );
}
