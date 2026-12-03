"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CUSTOMER_TYPES, CUSTOMER_TYPE_LABELS, EMIRATES } from "@/features/customers/constants";
import { createLeadAction } from "@/features/leads/actions";
import { LEAD_SOURCES, LEAD_SOURCE_LABELS } from "@/features/leads/constants";
import { initialActionState } from "@/types/action-state";

const FIELDSET = "bg-card shadow-soft grid gap-4 rounded-2xl border p-6 sm:grid-cols-2";
const LEGEND = "text-navy bg-card -mb-1 px-2 text-sm font-semibold";

export function LeadForm() {
  const [state, formAction, pending] = useActionState(createLeadAction, initialActionState);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : {};

  /** Shared props for a text input: accessibility, and keep what was typed after an error. */
  const field = (name: string, hint?: string) => ({
    ...fieldA11y(name, errors[name]?.[0], hint),
    defaultValue: values[name] ?? "",
  });
  const select = (name: string) => ({ ...field(name), required: true });
  /** Remounts a select after an error so it shows the choice that was submitted. */
  const selectKey = (name: string) => `${name}-${values[name] ?? ""}`;

  return (
    <form action={formAction} className="grid max-w-3xl gap-5" noValidate>
      {state.status === "error" && state.message ? (
        <p
          role="alert"
          className="rounded-xl border border-red-600/30 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {state.message}
        </p>
      ) : null}

      <p className="text-muted-foreground text-sm">
        Fields marked <span className="text-destructive">*</span> are required.
      </p>

      <fieldset className={FIELDSET}>
        <legend className={LEGEND}>Lead information</legend>
        <FormField id="source" label="Lead source" required error={errors.source?.[0]}>
          <NativeSelect key={selectKey("source")} {...select("source")}>
            <option value="" disabled>
              Select…
            </option>
            {LEAD_SOURCES.map((source) => (
              <option key={source} value={source}>
                {LEAD_SOURCE_LABELS[source]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField
          id="customerType"
          label="Customer type"
          required
          error={errors.customerType?.[0]}
        >
          <NativeSelect key={selectKey("customerType")} {...select("customerType")}>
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
        <div className="sm:col-span-2">
          <FormField
            id="name"
            label="Farm, company or farmer name"
            required
            error={errors.name?.[0]}
          >
            <Input {...field("name")} maxLength={120} required />
          </FormField>
        </div>
      </fieldset>

      <fieldset className={FIELDSET}>
        <legend className={LEGEND}>Contact</legend>
        <FormField
          id="contactPerson"
          label="Contact person"
          required
          error={errors.contactPerson?.[0]}
        >
          <Input {...field("contactPerson")} maxLength={120} required />
        </FormField>
        <FormField
          id="phone"
          label="Phone"
          required
          error={errors.phone?.[0]}
          hint="e.g. +971 50 123 4567"
        >
          <Input
            {...field("phone", "e.g. +971 50 123 4567")}
            type="tel"
            autoComplete="off"
            maxLength={20}
            required
          />
        </FormField>
        <FormField id="email" label="Email" error={errors.email?.[0]}>
          <Input {...field("email")} type="email" autoComplete="off" maxLength={200} />
        </FormField>
      </fieldset>

      <fieldset className={FIELDSET}>
        <legend className={LEGEND}>Farm details</legend>
        <FormField id="farmName" label="Farm name" error={errors.farmName?.[0]}>
          <Input {...field("farmName")} maxLength={120} />
        </FormField>
        <FormField id="emirate" label="Emirate" required error={errors.emirate?.[0]}>
          <NativeSelect key={selectKey("emirate")} {...select("emirate")}>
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
          <Input {...field("location")} maxLength={200} />
        </FormField>
        <FormField id="farmSizeHa" label="Farm size (hectares)" error={errors.farmSizeHa?.[0]}>
          <Input {...field("farmSizeHa")} inputMode="decimal" maxLength={9} />
        </FormField>
        <div className="sm:col-span-2">
          <FormField id="crops" label="Main crops" error={errors.crops?.[0]}>
            <Input {...field("crops")} maxLength={200} />
          </FormField>
        </div>
        <div className="sm:col-span-2">
          <FormField id="notes" label="Notes" error={errors.notes?.[0]}>
            <Textarea {...field("notes")} rows={3} maxLength={1000} />
          </FormField>
        </div>
      </fieldset>

      <div className="flex gap-3">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Checking and saving…" : "Create lead"}
        </Button>
        <Link href="/user/leads" className={buttonVariants({ variant: "outline", size: "lg" })}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
