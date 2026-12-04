"use client";

import { Plus } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { addContactAction } from "@/features/customers/contact-actions";
import { CONTACT_LANGUAGES } from "@/features/customers/contacts";
import { cn } from "@/lib/utils";
import { initialActionState } from "@/types/action-state";

/** The "Add contact" button and the form it opens. */
export function AddContactForm({ customerId }: { customerId: string }) {
  const [state, formAction, pending] = useActionState(
    addContactAction.bind(null, customerId),
    initialActionState,
  );
  const details = useRef<HTMLDetailsElement>(null);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : {};

  // Close the form once the contact has been added.
  useEffect(() => {
    if (state.status === "saved" && details.current) details.current.open = false;
  }, [state]);

  const field = (name: string) => ({
    ...fieldA11y(`contact-${name}`, errors[name]?.[0]),
    name,
    defaultValue: values[name] ?? "",
  });

  return (
    <div className="mt-4 border-t pt-4">
      {state.status === "saved" ? (
        <p role="status" className="text-primary mb-2 text-sm font-medium">
          Contact added.
        </p>
      ) : null}
      <details ref={details}>
        <summary
          className={cn(
            buttonVariants({ variant: "outline" }),
            "w-full cursor-pointer list-none [&::-webkit-details-marker]:hidden",
          )}
        >
          <Plus aria-hidden /> Add contact
        </summary>
        <form action={formAction} className="mt-4 grid gap-4" noValidate>
          {state.status === "error" && state.message ? (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
              {state.message}
            </p>
          ) : null}
          <FormField id="contact-name" label="Name" required error={errors.name?.[0]}>
            <Input {...field("name")} maxLength={120} required />
          </FormField>
          <FormField id="contact-role" label="Role" error={errors.role?.[0]}>
            <Input {...field("role")} maxLength={80} />
          </FormField>
          <FormField id="contact-phone" label="Phone" required error={errors.phone?.[0]}>
            <Input {...field("phone")} type="tel" maxLength={20} required />
          </FormField>
          <FormField id="contact-email" label="Email" error={errors.email?.[0]}>
            <Input {...field("email")} type="email" maxLength={200} />
          </FormField>
          <FormField id="contact-language" label="Language" error={errors.language?.[0]}>
            <NativeSelect key={values.language ?? ""} {...field("language")}>
              <option value="">Not set</option>
              {CONTACT_LANGUAGES.map((language) => (
                <option key={language} value={language}>
                  {language}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save contact"}
          </Button>
        </form>
      </details>
    </div>
  );
}
