"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CUSTOMER_TYPE_LABELS } from "@/features/customers/constants";
import type { Customer } from "@/features/customers/types";
import type { DeliveryMethod } from "@/features/delivery/types";
import { createQuotationAction } from "@/features/quotations/actions";
import { MAX_LINES } from "@/features/quotations/constants";
import type { SalesProduct } from "@/features/products/types";
import { formatAED } from "@/lib/money";
import { VALIDITY_DAYS, VAT_PERCENT, calculateTotals, unitPriceFils } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { initialActionState } from "@/types/action-state";

type Line = { key: number; productId: string; quantity: string };

/** A read-only amount in a product row, lined up with the inputs beside it. */
function Figure({
  label,
  strong = false,
  children,
}: {
  label: string;
  strong?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <span className="text-sm font-medium">{label}</span>
      <span
        className={cn(
          "flex min-h-10 items-center text-sm whitespace-nowrap",
          strong ? "font-semibold" : "text-muted-foreground",
        )}
      >
        {children}
      </span>
    </div>
  );
}

export function QuotationForm({
  customers,
  products,
  deliveryMethods,
  defaultCustomerId,
}: {
  /** Preselects this customer, e.g. when starting a deal from their profile. */
  defaultCustomerId?: string;
  customers: Customer[];
  products: SalesProduct[];
  deliveryMethods: DeliveryMethod[];
}) {
  const [state, formAction, pending] = useActionState(createQuotationAction, initialActionState);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};

  // Controlled state so nothing the user typed is lost when the server returns an error.
  const [customerId, setCustomerId] = useState(
    () => customers.find((customer) => customer.id === defaultCustomerId)?.id ?? "",
  );
  const [deliveryMethod, setDeliveryMethod] = useState(deliveryMethods[0]?.code ?? "");
  const [notes, setNotes] = useState("");
  const [nextKey, setNextKey] = useState(2);
  const [lines, setLines] = useState<Line[]>([{ key: 1, productId: "", quantity: "1" }]);

  const productById = new Map(products.map((product) => [product.id, product]));
  const method = deliveryMethods.find((candidate) => candidate.code === deliveryMethod);

  // Live preview only. The server recomputes every price when the quotation is saved.
  const priced = lines.flatMap((line) => {
    const product = productById.get(line.productId);
    const quantity = /^\d{1,6}$/.test(line.quantity) ? Number(line.quantity) : 0;
    if (!product || !method || quantity < 1) return [];
    return [{ key: line.key, unitPriceFils: unitPriceFils(product, method.code), quantity }];
  });
  const totals = calculateTotals(priced, method?.chargeFils ?? 0);
  const totalFor = (key: number) => {
    const index = priced.findIndex((line) => line.key === key);
    return index === -1 ? null : totals.lineTotals[index];
  };

  function updateLine(key: number, patch: Partial<Line>) {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  }

  /** Removes a product from the quotation. The only row is emptied instead, so one stays. */
  function removeLine(key: number) {
    if (lines.length > 1) {
      setLines((current) => current.filter((line) => line.key !== key));
      return;
    }
    // A new key gives a fresh row, without any error left over from the removed one.
    setLines([{ key: nextKey, productId: "", quantity: "1" }]);
    setNextKey((value) => value + 1);
  }

  const customerError = errors.customerId?.[0];
  const deliveryError = errors.deliveryMethod?.[0];

  return (
    <form action={formAction} className="grid max-w-4xl gap-6" noValidate>
      {state.status === "error" && state.message ? (
        <p role="alert" className="text-destructive text-sm">
          {state.message}
        </p>
      ) : null}

      <fieldset className="bg-card shadow-soft grid gap-4 rounded-2xl border p-6 sm:grid-cols-2">
        <legend className="text-primary bg-card -mb-1 px-2 text-sm font-semibold">
          Customer and delivery
        </legend>
        <FormField id="customerId" label="Customer" required error={customerError}>
          <NativeSelect
            {...fieldA11y("customerId", customerError)}
            value={customerId}
            onChange={(event) => setCustomerId(event.target.value)}
            required
          >
            <option value="" disabled>
              Select a customer…
            </option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name} ({CUSTOMER_TYPE_LABELS[customer.customerType]})
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField
          id="deliveryMethod"
          label="Delivery method"
          required
          error={deliveryError}
          hint={method?.description}
        >
          <NativeSelect
            {...fieldA11y("deliveryMethod", deliveryError, method?.description)}
            value={deliveryMethod}
            onChange={(event) =>
              setDeliveryMethod(event.target.value === "delivery" ? "delivery" : "collection")
            }
            required
          >
            {deliveryMethods.map((candidate) => (
              <option key={candidate.code} value={candidate.code}>
                {candidate.name} ({formatAED(candidate.chargeFils)})
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </fieldset>

      <fieldset className="bg-card shadow-soft grid gap-3 rounded-2xl border p-6">
        <legend className="text-primary bg-card -mb-1 px-2 text-sm font-semibold">Products</legend>
        {errors.items?.[0] ? (
          <p role="alert" className="text-destructive text-sm">
            {errors.items[0]}
          </p>
        ) : null}

        <div className="grid gap-3">
          {lines.map((line, index) => {
            const product = productById.get(line.productId);
            const productError = errors[`items.${index}.productId`]?.[0];
            const quantityError = errors[`items.${index}.quantity`]?.[0];
            const lineTotal = totalFor(line.key);
            const usedElsewhere = new Set(
              lines.filter((other) => other.key !== line.key).map((other) => other.productId),
            );
            return (
              <div
                key={line.key}
                className="bg-muted/40 grid items-start gap-3 rounded-xl border p-4 sm:grid-cols-[minmax(0,1fr)_7.5rem_6.5rem_7.5rem_auto]"
              >
                <FormField
                  id={`productId-${line.key}`}
                  label={`Product ${index + 1}`}
                  error={productError}
                >
                  <NativeSelect
                    {...fieldA11y(`productId-${line.key}`, productError)}
                    name="productId"
                    value={line.productId}
                    onChange={(event) => updateLine(line.key, { productId: event.target.value })}
                  >
                    <option value="">Select a product…</option>
                    {products
                      .filter((candidate) => !usedElsewhere.has(candidate.id))
                      .map((candidate) => (
                        <option key={candidate.id} value={candidate.id}>
                          {candidate.name} — {candidate.unit}
                        </option>
                      ))}
                  </NativeSelect>
                </FormField>
                <Figure label="Price">
                  {product && method ? formatAED(unitPriceFils(product, method.code)) : "—"}
                </Figure>
                <FormField id={`quantity-${line.key}`} label="Quantity" error={quantityError}>
                  <Input
                    {...fieldA11y(`quantity-${line.key}`, quantityError)}
                    name="quantity"
                    inputMode="numeric"
                    value={line.quantity}
                    onChange={(event) => updateLine(line.key, { quantity: event.target.value })}
                  />
                </FormField>
                <Figure label="Total" strong>
                  {typeof lineTotal === "number" ? formatAED(lineTotal) : "—"}
                </Figure>
                <div className="justify-self-end pt-7">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove product ${index + 1}`}
                    title="Remove product"
                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    onClick={() => removeLine(line.key)}
                  >
                    <Trash2 className="size-5" aria-hidden />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={lines.length >= MAX_LINES}
            onClick={() => {
              setLines((current) => [...current, { key: nextKey, productId: "", quantity: "1" }]);
              setNextKey((key) => key + 1);
            }}
          >
            Add product
          </Button>
        </div>
      </fieldset>

      <FormField id="notes" label="Notes" error={errors.notes?.[0]}>
        <Textarea
          {...fieldA11y("notes", errors.notes?.[0])}
          rows={3}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </FormField>

      <section
        aria-labelledby="totals-heading"
        className="bg-ink-panel text-ink-foreground shadow-soft rounded-2xl p-6"
      >
        <h2 id="totals-heading" className="mb-2 text-sm font-semibold">
          Price summary (preview)
        </h2>
        <dl className="grid max-w-xs gap-1 text-sm">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatAED(totals.subtotalFils)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Delivery charge</dt>
            <dd>{formatAED(totals.deliveryChargeFils)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>VAT ({VAT_PERCENT}%)</dt>
            <dd>{formatAED(totals.vatFils)}</dd>
          </div>
          <div className="flex justify-between border-t pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd>{formatAED(totals.totalFils)}</dd>
          </div>
        </dl>
        <p className="text-muted-foreground mt-3 text-xs">
          Valid for {VALIDITY_DAYS} days from the issue date. Final prices are calculated when you
          save.
        </p>
      </section>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" name="intent" value="submit" disabled={pending}>
          {pending ? "Saving…" : "Submit for approval"}
        </Button>
        <Button type="submit" name="intent" value="draft" variant="outline" disabled={pending}>
          Save as draft
        </Button>
        <Link href="/user/quotations" className={cn(buttonVariants({ variant: "ghost" }))}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
