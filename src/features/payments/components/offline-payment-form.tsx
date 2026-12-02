"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { submitOfflinePaymentAction } from "@/features/payments/actions";
import {
  PAYMENT_METHOD_HELP,
  PAYMENT_METHOD_LABELS,
  type OfflineMethod,
} from "@/features/payments/constants";
import { formatAED } from "@/lib/money";
import { initialActionState } from "@/types/action-state";

const REFERENCE_LABEL: Record<OfflineMethod, string> = {
  bank_transfer: "Transfer reference",
  cheque: "Cheque number",
  pdc: "Cheque number",
};

const DATE_LABEL: Record<"cheque" | "pdc", string> = {
  cheque: "Cheque date",
  pdc: "PDC date (post-dated)",
};

const EVIDENCE_HINT = {
  bank_transfer: "Upload your transfer slip or bank confirmation (PDF, PNG or JPEG, up to 5 MB).",
  cheque: "Upload a photo or scan of the cheque (PDF, PNG or JPEG, up to 5 MB).",
  pdc: "Upload a copy of the post-dated cheque (PDF, PNG or JPEG, up to 5 MB).",
} as const;

export function OfflinePaymentForm({
  orderId,
  orderNumber,
  method,
  totalFils,
}: {
  orderId: string;
  orderNumber: string;
  method: OfflineMethod;
  totalFils: number;
}) {
  const [state, formAction, pending] = useActionState(
    submitOfflinePaymentAction.bind(null, orderId, method),
    initialActionState,
  );
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const hasDate = method !== "bank_transfer";

  return (
    <form action={formAction} className="grid max-w-xl gap-5" noValidate>
      <div className="bg-card shadow-soft rounded-2xl border p-5 text-sm">
        <p className="font-semibold">{PAYMENT_METHOD_LABELS[method]}</p>
        <p className="text-muted-foreground mt-1">{PAYMENT_METHOD_HELP[method]}</p>
        <dl className="mt-3 grid gap-1">
          <div className="flex justify-between">
            <dt>Amount to pay</dt>
            <dd className="font-semibold">{formatAED(totalFils)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Sales order</dt>
            <dd className="font-mono text-xs">{orderNumber}</dd>
          </div>
          {method === "bank_transfer" ? (
            <>
              <div className="flex justify-between">
                <dt>Pay to</dt>
                <dd>Silal Demo Trading LLC</dd>
              </div>
              <div className="flex justify-between">
                <dt>IBAN</dt>
                <dd className="font-mono text-xs">AE00 0000 0000 0000 0000 000</dd>
              </div>
            </>
          ) : (
            <div className="flex justify-between">
              <dt>Cheque payable to</dt>
              <dd>Silal Demo Trading LLC</dd>
            </div>
          )}
        </dl>
        <p className="text-muted-foreground mt-3 text-xs">
          These payee details are fictional demo data. Never enter card details anywhere on this
          page.
        </p>
      </div>

      {state.status === "error" && state.message ? (
        <p role="alert" className="text-destructive text-sm">
          {state.message}
        </p>
      ) : null}

      <FormField
        id="reference"
        label={REFERENCE_LABEL[method]}
        required
        error={errors.reference?.[0]}
      >
        <Input {...fieldA11y("reference", errors.reference?.[0])} autoComplete="off" required />
      </FormField>

      {hasDate ? (
        <FormField
          id="chequeDate"
          label={DATE_LABEL[method === "pdc" ? "pdc" : "cheque"]}
          required
          error={errors.chequeDate?.[0]}
        >
          <Input {...fieldA11y("chequeDate", errors.chequeDate?.[0])} type="date" required />
        </FormField>
      ) : null}

      <FormField
        id="evidence"
        label="Proof of payment"
        required
        error={errors.evidence?.[0]}
        hint={EVIDENCE_HINT[method]}
      >
        <Input
          {...fieldA11y("evidence", errors.evidence?.[0], EVIDENCE_HINT[method])}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
          required
        />
      </FormField>

      <div>
        <Button type="submit" size="lg" className="h-11 rounded-full px-6" disabled={pending}>
          {pending ? "Uploading…" : "Submit for verification"}
        </Button>
      </div>
    </form>
  );
}
