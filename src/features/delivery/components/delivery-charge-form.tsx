"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { updateDeliveryChargeAction } from "@/features/delivery/actions";
import { filsToAedInput } from "@/lib/money";
import { initialActionState } from "@/types/action-state";

export function DeliveryChargeForm({
  code,
  chargeFils,
}: {
  code: "delivery" | "collection";
  chargeFils: number;
}) {
  const [state, formAction, pending] = useActionState(
    updateDeliveryChargeAction,
    initialActionState,
  );
  const id = `charge-${code}`;
  const error = state.status === "error" ? state.fieldErrors?.charge?.[0] : undefined;
  const typed = state.status === "error" ? state.values?.charge : undefined;

  return (
    <form action={formAction} className="flex items-end gap-3" noValidate>
      <input type="hidden" name="code" value={code} />
      <div className="w-40">
        <FormField id={id} label="Charge (AED)" error={error}>
          <Input
            {...fieldA11y(id, error)}
            name="charge"
            inputMode="decimal"
            defaultValue={typed ?? filsToAedInput(chargeFils)}
          />
        </FormField>
      </div>
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
      <p role="status" className="text-muted-foreground pb-2 text-sm">
        {state.status === "saved" ? "Saved." : null}
        {state.status === "error" && state.message ? state.message : null}
      </p>
    </form>
  );
}
