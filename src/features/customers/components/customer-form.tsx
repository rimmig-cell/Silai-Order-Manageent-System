"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { CUSTOMER_TYPES, CUSTOMER_TYPE_LABELS, EMIRATES } from "@/features/customers/constants";
import type { Customer } from "@/features/customers/types";
import { cn } from "@/lib/utils";
import { initialActionState, type ActionState } from "@/types/action-state";

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function CustomerForm({
  action,
  customer,
  submitLabel,
  owners,
  ownerId,
}: {
  /** Sales users the customer can belong to. */
  owners: { id: string; name: string }[];
  ownerId?: string | null;
  action: Action;
  customer?: Customer;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialActionState);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : {};
  // Keep what the user typed after a validation error; otherwise show the saved value.
  const v = (name: string, saved: string | null | undefined) => values[name] ?? saved ?? "";

  return (
    <form action={formAction} className="grid max-w-2xl gap-5" noValidate>
      {state.status === "error" && state.message ? (
        <p role="alert" className="text-destructive text-sm">
          {state.message}
        </p>
      ) : null}

      <fieldset className="bg-card shadow-soft grid gap-4 rounded-2xl border p-6 sm:grid-cols-2">
        <legend className="text-primary bg-card -mb-1 px-2 text-sm font-semibold">Customer</legend>
        <FormField
          id="customerType"
          label="Customer type"
          required
          error={errors.customerType?.[0]}
        >
          <NativeSelect
            {...fieldA11y("customerType", errors.customerType?.[0])}
            defaultValue={v("customerType", customer?.customerType)}
            required
          >
            <option value="" disabled>
              Select…
            </option>
            {CUSTOMER_TYPES.map((type) => (
              <option key={type} value={type}>
                {CUSTOMER_TYPE_LABELS[type]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="name" label="Name" required error={errors.name?.[0]}>
          <Input
            {...fieldA11y("name", errors.name?.[0])}
            defaultValue={v("name", customer?.name)}
            required
          />
        </FormField>
        <div className="sm:col-span-2">
          <FormField id="ownerId" label="Sales user" required error={errors.ownerId?.[0]}>
            <NativeSelect
              key={v("ownerId", ownerId)}
              {...fieldA11y("ownerId", errors.ownerId?.[0])}
              name="ownerId"
              defaultValue={v("ownerId", ownerId)}
              required
            >
              <option value="" disabled>
                Select who looks after this customer…
              </option>
              {owners.map((owner) => (
                <option key={owner.id} value={owner.id}>
                  {owner.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        </div>
      </fieldset>

      <fieldset className="bg-card shadow-soft grid gap-4 rounded-2xl border p-6 sm:grid-cols-2">
        <legend className="text-primary bg-card -mb-1 px-2 text-sm font-semibold">Contact</legend>
        <FormField id="contactPerson" label="Contact person" error={errors.contactPerson?.[0]}>
          <Input
            {...fieldA11y("contactPerson", errors.contactPerson?.[0])}
            defaultValue={v("contactPerson", customer?.contactPerson)}
          />
        </FormField>
        <FormField
          id="phone"
          label="Phone"
          required
          error={errors.phone?.[0]}
          hint="e.g. +971 50 123 4567"
        >
          <Input
            {...fieldA11y("phone", errors.phone?.[0], "e.g. +971 50 123 4567")}
            type="tel"
            autoComplete="off"
            defaultValue={v("phone", customer?.phone)}
            required
          />
        </FormField>
        <FormField id="email" label="Email" error={errors.email?.[0]}>
          <Input
            {...fieldA11y("email", errors.email?.[0])}
            type="email"
            defaultValue={v("email", customer?.email)}
          />
        </FormField>
      </fieldset>

      <fieldset className="bg-card shadow-soft grid gap-4 rounded-2xl border p-6 sm:grid-cols-2">
        <legend className="text-primary bg-card -mb-1 px-2 text-sm font-semibold">
          Farm details
        </legend>
        <FormField id="farmName" label="Farm name" error={errors.farmName?.[0]}>
          <Input
            {...fieldA11y("farmName", errors.farmName?.[0])}
            defaultValue={v("farmName", customer?.farmName)}
          />
        </FormField>
        <FormField id="emirate" label="Emirate" required error={errors.emirate?.[0]}>
          <NativeSelect
            {...fieldA11y("emirate", errors.emirate?.[0])}
            defaultValue={v("emirate", customer?.emirate)}
            required
          >
            <option value="" disabled>
              Select…
            </option>
            {EMIRATES.map((emirate) => (
              <option key={emirate} value={emirate}>
                {emirate}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="location" label="Location / address" error={errors.location?.[0]}>
          <Input
            {...fieldA11y("location", errors.location?.[0])}
            defaultValue={v("location", customer?.location)}
          />
        </FormField>
        <FormField id="farmSizeHa" label="Farm size (hectares)" error={errors.farmSizeHa?.[0]}>
          <Input
            {...fieldA11y("farmSizeHa", errors.farmSizeHa?.[0])}
            inputMode="decimal"
            defaultValue={v("farmSizeHa", customer?.farmSizeHa)}
          />
        </FormField>
        <div className="sm:col-span-2">
          <FormField id="crops" label="Main crops" error={errors.crops?.[0]}>
            <Input
              {...fieldA11y("crops", errors.crops?.[0])}
              defaultValue={v("crops", customer?.crops)}
            />
          </FormField>
        </div>
      </fieldset>

      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
        <Link href="/admin/customers" className={cn(buttonVariants({ variant: "outline" }))}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
