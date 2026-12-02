"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginAction } from "@/features/auth/actions";
import type { Role } from "@/features/auth/constants";
import { initialActionState } from "@/types/action-state";

export function LoginForm({ portal }: { portal: Role }) {
  const [state, formAction, pending] = useActionState(loginAction, initialActionState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  const message = state.status === "error" ? state.message : undefined;

  return (
    <form action={formAction} className="grid gap-4" noValidate>
      <input type="hidden" name="portal" value={portal} />

      {message ? (
        <p role="alert" className="text-destructive text-sm">
          {message}
        </p>
      ) : null}

      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          aria-invalid={fieldErrors?.email ? true : undefined}
          aria-describedby={fieldErrors?.email ? "email-error" : undefined}
        />
        {fieldErrors?.email ? (
          <p id="email-error" className="text-destructive text-sm">
            {fieldErrors.email[0]}
          </p>
        ) : null}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={fieldErrors?.password ? true : undefined}
          aria-describedby={fieldErrors?.password ? "password-error" : undefined}
        />
        {fieldErrors?.password ? (
          <p id="password-error" className="text-destructive text-sm">
            {fieldErrors.password[0]}
          </p>
        ) : null}
      </div>

      <Button type="submit" disabled={pending} className="h-11 rounded-full">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
