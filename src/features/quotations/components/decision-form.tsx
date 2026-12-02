"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { decideQuotationAction } from "@/features/quotations/actions";
import { initialActionState } from "@/types/action-state";

export function DecisionForm({
  quotationId,
  isExpired,
}: {
  quotationId: string;
  isExpired: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    decideQuotationAction.bind(null, quotationId),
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
      <h2 className="font-semibold">Your decision</h2>

      {isExpired ? (
        <p role="note" className="text-muted-foreground text-sm">
          This quotation has expired, so it can no longer be approved. You can still reject it.
        </p>
      ) : null}
      {message ? (
        <p role="alert" className="text-destructive text-sm">
          {message}
        </p>
      ) : null}

      <FormField
        id="comment"
        label="Comment"
        error={commentError}
        hint="Required when rejecting. Visible to the sales user."
      >
        <Textarea
          {...fieldA11y(
            "comment",
            commentError,
            "Required when rejecting. Visible to the sales user.",
          )}
          rows={3}
        />
      </FormField>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" name="decision" value="approve" disabled={pending || isExpired}>
          {pending ? "Saving…" : "Approve"}
        </Button>
        <Button
          type="submit"
          name="decision"
          value="reject"
          variant="destructive"
          disabled={pending}
        >
          Reject
        </Button>
      </div>
    </form>
  );
}
