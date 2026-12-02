"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PRODUCT_CATEGORIES, PRODUCT_CATEGORY_LABELS } from "@/features/products/constants";
import type { Product } from "@/features/products/types";
import { cn } from "@/lib/utils";
import { filsToAedInput } from "@/lib/money";
import { initialActionState, type ActionState } from "@/types/action-state";

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function ProductForm({
  action,
  product,
  submitLabel,
}: {
  action: Action;
  product?: Product;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialActionState);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : {};
  const v = (name: string, saved: string | null | undefined) => values[name] ?? saved ?? "";
  const price = (fils: number | null | undefined) => (fils == null ? "" : filsToAedInput(fils));

  return (
    <form action={formAction} className="grid max-w-2xl gap-5" noValidate>
      {state.status === "error" && state.message ? (
        <p role="alert" className="text-destructive text-sm">
          {state.message}
        </p>
      ) : null}

      <fieldset className="bg-card shadow-soft grid gap-4 rounded-2xl border p-6 sm:grid-cols-2">
        <legend className="text-primary bg-card -mb-1 px-2 text-sm font-semibold">Product</legend>
        <FormField id="sku" label="SKU" required error={errors.sku?.[0]} hint="e.g. SD-TOM-001">
          <Input
            {...fieldA11y("sku", errors.sku?.[0], "e.g. SD-TOM-001")}
            defaultValue={v("sku", product?.sku)}
            required
          />
        </FormField>
        <FormField id="name" label="Name" required error={errors.name?.[0]}>
          <Input
            {...fieldA11y("name", errors.name?.[0])}
            defaultValue={v("name", product?.name)}
            required
          />
        </FormField>
        <FormField id="category" label="Category" required error={errors.category?.[0]}>
          <NativeSelect
            {...fieldA11y("category", errors.category?.[0])}
            defaultValue={v("category", product?.category)}
            required
          >
            <option value="" disabled>
              Select…
            </option>
            {PRODUCT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {PRODUCT_CATEGORY_LABELS[category]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField
          id="unit"
          label="Unit"
          required
          error={errors.unit?.[0]}
          hint="e.g. packet (1,000 seeds), tray (104 plants)"
        >
          <Input
            {...fieldA11y("unit", errors.unit?.[0], "e.g. packet (1,000 seeds), tray (104 plants)")}
            defaultValue={v("unit", product?.unit)}
            required
          />
        </FormField>
        <div className="sm:col-span-2">
          <FormField id="description" label="Description" error={errors.description?.[0]}>
            <Textarea
              {...fieldA11y("description", errors.description?.[0])}
              rows={3}
              defaultValue={v("description", product?.description)}
            />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="bg-card shadow-soft grid gap-4 rounded-2xl border p-6 sm:grid-cols-3">
        <legend className="text-primary bg-card -mb-1 px-2 text-sm font-semibold">
          Pricing (AED)
        </legend>
        <FormField id="costPrice" label="Cost price" required error={errors.costPrice?.[0]}>
          <Input
            {...fieldA11y("costPrice", errors.costPrice?.[0])}
            inputMode="decimal"
            defaultValue={v("costPrice", price(product?.costFils))}
            required
          />
        </FormField>
        <FormField
          id="sellingPrice"
          label="Selling price"
          required
          error={errors.sellingPrice?.[0]}
          hint="Seedlings: without transport (collection)"
        >
          <Input
            {...fieldA11y(
              "sellingPrice",
              errors.sellingPrice?.[0],
              "Seedlings: without transport (collection)",
            )}
            inputMode="decimal"
            defaultValue={v("sellingPrice", price(product?.sellingFils))}
            required
          />
        </FormField>
        <FormField
          id="sellingPriceTransport"
          label="Selling price with transport"
          error={errors.sellingPriceTransport?.[0]}
          hint="Seedlings only (used for delivery)"
        >
          <Input
            {...fieldA11y(
              "sellingPriceTransport",
              errors.sellingPriceTransport?.[0],
              "Seedlings only (used for delivery)",
            )}
            inputMode="decimal"
            defaultValue={v("sellingPriceTransport", price(product?.sellingTransportFils))}
          />
        </FormField>
      </fieldset>

      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
        <Link href="/admin/products" className={cn(buttonVariants({ variant: "outline" }))}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
