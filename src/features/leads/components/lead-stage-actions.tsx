"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { changeLeadStageAction } from "@/features/leads/actions";
import { MAX_STAGE_NOTE, type LeadStatus } from "@/features/leads/constants";
import { initialActionState } from "@/types/action-state";

const COPY = {
  new: {
    title: "Next step: start working on this lead",
    help: "Move the lead to In progress once you begin contacting the prospect.",
    label: "Note (optional)",
  },
  in_progress: {
    title: "Decision",
    help: "Qualifying creates a customer record, ready for quotations. Disqualifying needs a reason. Both are final.",
    label: "Note (required to disqualify)",
  },
};

/** The buttons that move an open lead along its path. Final stages show nothing here. */
export function LeadStageActions({ leadId, status }: { leadId: string; status: LeadStatus }) {
  const [state, formAction, pending] = useActionState(
    changeLeadStageAction.bind(null, leadId),
    initialActionState,
  );
  if (status !== "new" && status !== "in_progress") return null;

  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : {};
  const copy = COPY[status];

  return (
    <section aria-labelledby="stage-heading" className="bg-card shadow-soft rounded-2xl border p-6">
      <h2 id="stage-heading" className="text-lg font-semibold">
        {copy.title}
      </h2>
      <p className="text-muted-foreground mt-1 text-sm">{copy.help}</p>

      {state.status === "error" && state.message ? (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-red-600/30 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {state.message}
        </p>
      ) : null}

      <form action={formAction} className="mt-4 grid gap-4" noValidate>
        <FormField id="note" label={copy.label} error={errors.note?.[0]}>
          <Textarea
            {...fieldA11y("note", errors.note?.[0])}
            key={status}
            defaultValue={values.note ?? ""}
            rows={3}
            maxLength={MAX_STAGE_NOTE}
          />
        </FormField>
        <div className="flex flex-wrap gap-3">
          {status === "new" ? (
            <Button type="submit" name="to" value="in_progress" size="lg" disabled={pending}>
              Start progress
            </Button>
          ) : (
            <>
              <Button type="submit" name="to" value="qualified" size="lg" disabled={pending}>
                Mark as qualified
              </Button>
              <Button
                type="submit"
                name="to"
                value="disqualified"
                variant="destructive"
                size="lg"
                disabled={pending}
              >
                Disqualify
              </Button>
            </>
          )}
        </div>
      </form>
    </section>
  );
}
