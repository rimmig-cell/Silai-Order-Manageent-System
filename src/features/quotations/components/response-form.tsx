"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { respondToQuotationAction } from "@/features/quotations/actions";
import { initialActionState } from "@/types/action-state";

const HINT = "Optional. Your reply is shared with the Silal team.";

export function ResponseForm({
  quotationId,
  isExpired,
}: {
  quotationId: string;
  isExpired: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    respondToQuotationAction.bind(null, quotationId),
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
      <div>
        <h2 className="font-display text-xl font-semibold">Your response</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Please accept or reject this quotation. Your response is final and is recorded with your
          name, the date and the time.
        </p>
      </div>

      {isExpired ? (
        <p role="note" className="text-muted-foreground text-sm">
          This quotation has expired, so it can no longer be accepted. You can still reject it.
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
        <Button
          type="submit"
          name="response"
          value="accept"
          size="lg"
          className="h-11 rounded-full px-6"
          disabled={pending || isExpired}
        >
          {pending ? "Saving…" : "Accept Quotation"}
        </Button>
        <Button
          type="submit"
          name="response"
          value="reject"
          variant="outline"
          size="lg"
          className="text-destructive hover:text-destructive h-11 rounded-full px-6"
          disabled={pending}
        >
          Reject Quotation
        </Button>
      </div>
    </form>
  );
}
