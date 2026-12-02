"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { reviewPaymentAction } from "@/features/payments/actions";
import { initialActionState } from "@/types/action-state";

const HINT = "Required when rejecting. The customer can see a rejection reason.";

export function PaymentReviewForm({ paymentId }: { paymentId: string }) {
  const [state, formAction, pending] = useActionState(
    reviewPaymentAction.bind(null, paymentId),
    initialActionState,
  );
  const commentError = state.status === "error" ? state.fieldErrors?.comment?.[0] : undefined;
  const message = state.status === "error" ? state.message : undefined;

  return (
    <form
      action={formAction}
      className="bg-card shadow-soft grid max-w-xl gap-4 rounded-3xl border p-6"
      noValidate
    >
      <h2 className="font-display text-xl font-semibold">Your decision</h2>
      {message ? (
        <p role="alert" className="text-destructive text-sm">
          {message}
        </p>
      ) : null}

      <FormField id="comment" label="Comment" error={commentError} hint={HINT}>
        <Textarea {...fieldA11y("comment", commentError, HINT)} rows={3} />
      </FormField>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" name="decision" value="verify" disabled={pending}>
          {pending ? "Saving…" : "Verify payment"}
        </Button>
        <Button
          type="submit"
          name="decision"
          value="reject"
          variant="destructive"
          disabled={pending}
        >
          Reject payment
        </Button>
      </div>
    </form>
  );
}
