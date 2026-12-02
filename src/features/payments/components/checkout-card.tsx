"use client";

import { Lock, ShieldAlert } from "lucide-react";
import { useActionState, useState } from "react";

import { BrandMark } from "@/components/layout/brand-mark";
import { Button } from "@/components/ui/button";
import { payByCardAction } from "@/features/payments/actions";
import { CARD_OUTCOMES, CARD_SCENARIOS, type CardOutcome } from "@/features/payments/constants";
import { formatAED } from "@/lib/money";
import { VAT_PERCENT } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { initialActionState } from "@/types/action-state";

type Summary = {
  orderNumber: string;
  customerName: string;
  items: { name: string; quantity: number; lineTotalFils: number }[];
  subtotalFils: number;
  deliveryChargeFils: number;
  vatFils: number;
  totalFils: number;
};

/** A read-only field that LOOKS like a card input but has no `name`, so it can never be submitted. */
function DemoField({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-slate-600">
        {label}
      </label>
      <input
        id={id}
        value={value}
        readOnly
        aria-readonly
        tabIndex={-1}
        autoComplete="off"
        className="h-11 w-full cursor-not-allowed rounded-md border border-slate-300 bg-slate-100 px-3 font-mono text-sm text-slate-700 outline-none"
      />
    </div>
  );
}

/**
 * A Stripe-INSPIRED checkout page that is entirely simulated:
 *  - it does not talk to Stripe or any payment network;
 *  - the card fields are read-only demo values and have no `name`, so NOTHING typed or shown is
 *    ever sent to the server;
 *  - the only thing submitted is which test scenario the customer picked.
 */
export function CheckoutCard({ orderId, summary }: { orderId: string; summary: Summary }) {
  const [state, formAction, pending] = useActionState(
    payByCardAction.bind(null, orderId),
    initialActionState,
  );
  const [outcome, setOutcome] = useState<CardOutcome>("succeeded");
  const scenario = CARD_SCENARIOS[outcome];
  const message = state.status === "error" ? state.message : undefined;

  return (
    <div className="shadow-soft mx-auto grid max-w-5xl overflow-hidden rounded-3xl border bg-white md:grid-cols-[1fr_1.15fr]">
      {/* Order summary */}
      <aside className="bg-ink-panel text-ink-foreground flex flex-col gap-6 p-8">
        <div className="flex items-center gap-2.5">
          <BrandMark className="size-8 rounded-lg" />
          <span className="font-display text-lg font-semibold">Silal Sales-to-Cash</span>
        </div>
        <div>
          <p className="text-sm text-white/70">Pay Silal</p>
          <p className="font-display mt-1 text-4xl font-semibold">{formatAED(summary.totalFils)}</p>
          <p className="mt-1 font-mono text-xs text-white/60">{summary.orderNumber}</p>
        </div>
        <ul className="grid gap-2 border-t border-white/15 pt-4 text-sm">
          {summary.items.map((item) => (
            <li key={item.name} className="flex justify-between gap-3">
              <span className="text-white/80">
                {item.name} <span className="text-white/50">× {item.quantity}</span>
              </span>
              <span>{formatAED(item.lineTotalFils)}</span>
            </li>
          ))}
        </ul>
        <dl className="grid gap-1 border-t border-white/15 pt-4 text-sm">
          <div className="flex justify-between text-white/70">
            <dt>Subtotal</dt>
            <dd>{formatAED(summary.subtotalFils)}</dd>
          </div>
          <div className="flex justify-between text-white/70">
            <dt>Delivery</dt>
            <dd>{formatAED(summary.deliveryChargeFils)}</dd>
          </div>
          <div className="flex justify-between text-white/70">
            <dt>VAT ({VAT_PERCENT}%)</dt>
            <dd>{formatAED(summary.vatFils)}</dd>
          </div>
          <div className="flex justify-between pt-2 text-base font-semibold">
            <dt>Total due</dt>
            <dd>{formatAED(summary.totalFils)}</dd>
          </div>
        </dl>
        <p className="mt-auto text-xs text-white/50">
          Powered by <span className="font-semibold text-white/70">Stripe</span> (simulated demo)
        </p>
      </aside>

      {/* Payment form */}
      <form action={formAction} className="grid content-start gap-5 p-8" noValidate>
        <div
          role="note"
          className="flex gap-3 rounded-xl border border-amber-500/50 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p>
            <strong>Simulated demo.</strong> This page only imitates a Stripe-style checkout. It is
            not connected to Stripe or any bank, no real card is charged, and card details are never
            collected, sent or stored.
          </p>
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-semibold">
            Choose what the simulated payment does
          </legend>
          {CARD_OUTCOMES.map((key) => (
            <label
              key={key}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition-colors",
                outcome === key ? "border-indigo-500 bg-indigo-50" : "hover:bg-slate-50",
              )}
            >
              <input
                type="radio"
                name="outcome"
                value={key}
                checked={outcome === key}
                onChange={() => setOutcome(key)}
                className="mt-1 accent-indigo-600"
              />
              <span>
                <span className="block font-medium">{CARD_SCENARIOS[key].label}</span>
                <span className="text-muted-foreground block text-xs">
                  {CARD_SCENARIOS[key].description}
                </span>
              </span>
            </label>
          ))}
        </fieldset>

        <div className="grid gap-3 rounded-xl border bg-white p-4">
          <p className="text-sm font-semibold">Card details (demo values, read-only)</p>
          <DemoField id="demo-number" label="Card number" value={scenario.demoNumber} />
          <div className="grid grid-cols-2 gap-3">
            <DemoField id="demo-expiry" label="Expiry" value="12 / 34" />
            <DemoField id="demo-cvc" label="CVC" value="123" />
          </div>
          <DemoField id="demo-name" label="Name on card" value={summary.customerName} />
          <p className="text-muted-foreground text-xs">
            These are Stripe&apos;s public test values, shown for realism. They cannot be edited and
            are not sent.
          </p>
        </div>

        {message ? (
          <p
            role="alert"
            className="text-destructive border-destructive/40 bg-destructive/5 rounded-lg border p-3 text-sm"
          >
            {message}
          </p>
        ) : null}

        <Button
          type="submit"
          disabled={pending}
          className="h-12 rounded-md bg-indigo-600 text-base hover:bg-indigo-700"
        >
          <Lock className="size-4" aria-hidden />
          {pending ? "Processing…" : `Pay ${formatAED(summary.totalFils)}`}
        </Button>
      </form>
    </div>
  );
}
