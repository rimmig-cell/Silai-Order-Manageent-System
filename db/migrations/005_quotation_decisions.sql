-- Step 4: manager approval / rejection of quotations.

ALTER TABLE quotations
  ADD COLUMN decided_by       uuid REFERENCES users (id),
  ADD COLUMN decided_at       timestamptz,
  ADD COLUMN decision_comment text,
  -- A quotation has a decision maker and time exactly when it is approved or rejected.
  ADD CONSTRAINT quotation_decision_complete CHECK (
    (status IN ('approved', 'rejected')) = (decided_by IS NOT NULL AND decided_at IS NOT NULL)
  ),
  -- Rejections must explain why.
  ADD CONSTRAINT quotation_rejection_has_comment CHECK (
    status <> 'rejected' OR (decision_comment IS NOT NULL AND length(trim(decision_comment)) > 0)
  );

CREATE INDEX quotations_decided_by_idx ON quotations (decided_by);
