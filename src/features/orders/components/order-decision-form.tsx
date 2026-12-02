"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { decideOrderAction } from "@/features/orders/actions";
import { initialActionState } from "@/types/action-state";

const HINT = "Required when rejecting. Recorded in the order history.";

export function OrderDecisionForm({ orderId, lowMargin }: { orderId: string; lowMargin: boolean }) {
  const [state, formAction, pending] = useActionState(
    decideOrderAction.bind(null, orderId),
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
      {lowMargin ? (
        <p role="note" className="rounded-lg border border-amber-500/40 bg-amber-50 p-3 text-sm">
          This order has a low gross margin. Please review the prices before approving.
        </p>
      ) : null}
      {message ? (
        <p role="alert" className="text-destructive text-sm">
          {message}
        </p>
      ) : null}

      <FormField id="comment" label="Comment" error={commentError} hint={HINT}>
        <Textarea {...fieldA11y("comment", commentError, HINT)} rows={3} />
      </FormField>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" name="decision" value="approve" disabled={pending}>
          {pending ? "Saving…" : "Approve order"}
        </Button>
        <Button
          type="submit"
          name="decision"
          value="reject"
          variant="destructive"
          disabled={pending}
        >
          Reject order
        </Button>
      </div>
    </form>
  );
}
