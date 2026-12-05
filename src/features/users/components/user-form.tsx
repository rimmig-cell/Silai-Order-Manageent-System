"use client";

import type { Route } from "next";
import Link from "next/link";
import { useActionState, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { createUserAction, updateUserAction } from "@/features/users/actions";
import { PasswordFields } from "@/features/users/components/password-fields";
import type { Person, StaffUser } from "@/features/users/queries";
import { STAFF_ROLES, STAFF_ROLE_LABELS, supervisorRole } from "@/features/users/schemas";
import { initialActionState } from "@/types/action-state";

/** Adds a person, or edits one when `user` is given. */
export function UserForm({
  managers,
  admins,
  user,
}: {
  managers: Person[];
  admins: Person[];
  user?: StaffUser;
}) {
  const [state, formAction, pending] = useActionState(
    user ? updateUserAction.bind(null, user.id) : createUserAction,
    initialActionState,
  );
  const failed = state.status === "error";
  const errors = failed ? (state.fieldErrors ?? {}) : {};
  const values = failed ? (state.values ?? {}) : {};
  const [role, setRole] = useState<string>(user?.role ?? "");

  // Who can be reported to depends on the role.
  const supervisors =
    role === "manager"
      ? admins.filter((person) => person.id !== user?.id)
      : role === "user"
        ? managers.filter((person) => person.id !== user?.id)
        : [];
  const wanted = values.managerId ?? user?.managerId ?? "";
  const supervisor = supervisors.some((person) => person.id === wanted)
    ? wanted
    : supervisors.length === 1
      ? (supervisors[0]?.id ?? "")
      : "";
  const supervisorLabel =
    role && supervisorRole(role === "manager" ? "manager" : "user") === "admin"
      ? "Manager (Admin)"
      : "Manager";
  const active = failed ? values.isActive === "on" : (user?.isActive ?? true);
  const cancelHref = (user ? `/admin/users/${user.id}` : "/admin/users") as Route;

  const field = (name: string, saved?: string | null) => ({
    ...fieldA11y(name, errors[name]?.[0]),
    name,
    defaultValue: values[name] ?? saved ?? "",
  });

  return (
    <form action={formAction} className="grid max-w-2xl gap-5" noValidate>
      {failed && state.message ? (
        <p role="alert" className="text-destructive text-sm">
          {state.message}
        </p>
      ) : null}

      <fieldset className="bg-card shadow-soft grid gap-4 rounded-2xl border p-6 sm:grid-cols-2">
        <legend className="text-primary bg-card -mb-1 px-2 text-sm font-semibold">Person</legend>
        <FormField id="fullName" label="Full name" required error={errors.fullName?.[0]}>
          <Input {...field("fullName", user?.name)} maxLength={120} autoComplete="off" required />
        </FormField>
        <FormField id="jobTitle" label="Job title" error={errors.jobTitle?.[0]}>
          <Input {...field("jobTitle", user?.jobTitle)} maxLength={80} autoComplete="off" />
        </FormField>
        <FormField id="email" label="Email (used to sign in)" required error={errors.email?.[0]}>
          <Input
            {...field("email", user?.email)}
            type="email"
            maxLength={200}
            autoComplete="off"
            required
          />
        </FormField>
        <FormField id="phone" label="Phone" required error={errors.phone?.[0]}>
          <Input
            {...field("phone", user?.phone)}
            type="tel"
            maxLength={20}
            autoComplete="off"
            required
          />
        </FormField>
      </fieldset>

      <fieldset className="bg-card shadow-soft grid gap-4 rounded-2xl border p-6 sm:grid-cols-2">
        <legend className="text-primary bg-card -mb-1 px-2 text-sm font-semibold">
          Role and reporting line
        </legend>
        <FormField id="role" label="Role" required error={errors.role?.[0]}>
          <NativeSelect
            key={`role-${values.role ?? ""}`}
            {...fieldA11y("role", errors.role?.[0])}
            name="role"
            defaultValue={role}
            onChange={(event) => setRole(event.target.value)}
            required
          >
            <option value="" disabled>
              Select a role…
            </option>
            {STAFF_ROLES.map((value) => (
              <option key={value} value={value}>
                {STAFF_ROLE_LABELS[value]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="managerId" label={supervisorLabel} required error={errors.managerId?.[0]}>
          <NativeSelect
            key={`manager-${role}-${supervisor}`}
            {...fieldA11y("managerId", errors.managerId?.[0])}
            name="managerId"
            defaultValue={supervisor}
            disabled={!role}
            required
          >
            <option value="" disabled>
              {role ? "Select a manager…" : "Choose a role first"}
            </option>
            {supervisors.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <div className="sm:col-span-2">
          <label className="flex items-start gap-3 text-sm">
            <input
              key={`active-${String(active)}`}
              type="checkbox"
              name="isActive"
              defaultChecked={active}
              aria-invalid={errors.isActive ? true : undefined}
              aria-describedby="isActive-help"
              className="accent-primary mt-0.5 size-5"
            />
            <span>
              <span className="font-medium">Active</span>
              <span id="isActive-help" className="text-muted-foreground block">
                Only an active person can sign in.
              </span>
            </span>
          </label>
          {errors.isActive?.[0] ? (
            <p role="alert" className="text-destructive mt-1 text-sm">
              {errors.isActive[0]}
            </p>
          ) : null}
        </div>
      </fieldset>

      {user ? null : (
        <fieldset className="bg-card shadow-soft grid gap-4 rounded-2xl border p-6 sm:grid-cols-2">
          <legend className="text-primary bg-card -mb-1 px-2 text-sm font-semibold">
            Password
          </legend>
          <PasswordFields errors={errors} />
        </fieldset>
      )}

      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : user ? "Save changes" : "Create user"}
        </Button>
        <Link href={cancelHref} className={buttonVariants({ variant: "outline" })}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
