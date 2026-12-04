"use client";

import { ClipboardList, Phone, Sprout, type LucideIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useActionState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CUSTOMER_TYPES, CUSTOMER_TYPE_LABELS, EMIRATES } from "@/features/customers/constants";
import { createLeadAction, updateLeadAction } from "@/features/leads/actions";
import { LEAD_SOURCES, LEAD_SOURCE_LABELS } from "@/features/leads/constants";
import { initialActionState } from "@/types/action-state";

/** One titled card of the form. */
function Section({
  id,
  icon: Icon,
  title,
  description,
  children,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="bg-card shadow-soft overflow-hidden rounded-2xl border"
    >
      <div className="bg-muted/40 flex items-center gap-3.5 border-b px-5 py-4 sm:px-6">
        <span
          aria-hidden
          className="bg-navy flex size-10 shrink-0 items-center justify-center rounded-xl text-white"
        >
          <Icon className="size-5" />
        </span>
        <div className="leading-tight">
          <h2 id={`${id}-heading`} className="text-navy text-base font-semibold">
            {title}
          </h2>
          <p className="text-muted-foreground mt-0.5 text-sm">{description}</p>
        </div>
      </div>
      <div className="grid gap-x-5 gap-y-5 p-5 sm:grid-cols-2 sm:p-6">{children}</div>
    </section>
  );
}

/** Records a new lead, or edits one when `lead` is given. */
export function LeadForm({ lead }: { lead?: { id: string; values: Record<string, string> } }) {
  const [state, formAction, pending] = useActionState(
    lead ? updateLeadAction.bind(null, lead.id) : createLeadAction,
    initialActionState,
  );
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : (lead?.values ?? {});
  const cancelHref = (lead ? `/user/leads/${lead.id}` : "/user/leads") as Route;

  /** Shared props for a text input: accessibility, and keep what was typed after an error. */
  const field = (name: string, hint?: string) => ({
    ...fieldA11y(name, errors[name]?.[0], hint),
    defaultValue: values[name] ?? "",
  });
  const select = (name: string) => ({ ...field(name), required: true });
  /** Remounts a select after an error so it shows the choice that was submitted. */
  const selectKey = (name: string) => `${name}-${values[name] ?? ""}`;

  return (
    <form action={formAction} className="grid gap-5" noValidate>
      {state.status === "error" && state.message ? (
        <p
          role="alert"
          className="rounded-xl border border-red-600/30 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {state.message}
        </p>
      ) : null}

      <Section
        id="lead-information"
        icon={ClipboardList}
        title="Lead information"
        description="Who the prospect is and how they reached us."
      >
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
      </Section>

      <Section
        id="lead-contact"
        icon={Phone}
        title="Contact details"
        description="Used to reach the prospect and to detect duplicates."
      >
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
        <FormField id="email" label="Email" error={errors.email?.[0]} hint="Optional">
          <Input {...field("email", "Optional")} type="email" autoComplete="off" maxLength={200} />
        </FormField>
      </Section>

      <Section
        id="lead-farm"
        icon={Sprout}
        title="Farm details"
        description="Where they are and what they grow."
      >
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
            <Textarea {...field("notes")} rows={4} maxLength={1000} />
          </FormField>
        </div>
      </Section>

      <div className="bg-card shadow-soft sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4">
        <p className="text-muted-foreground text-sm">
          Fields marked <span className="text-destructive">*</span> are required.
        </p>
        <div className="flex gap-3">
          <Link href={cancelHref} className={buttonVariants({ variant: "outline", size: "lg" })}>
            Cancel
          </Link>
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Checking and saving…" : lead ? "Save changes" : "Create lead"}
          </Button>
        </div>
      </div>
    </form>
  );
}
