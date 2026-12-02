-- Customer Portal, part 2: customer logins and the customer's accept/reject decision.

-- A customer login belongs to exactly one customer record; staff logins belong to none.
ALTER TABLE users
  ADD COLUMN customer_id uuid UNIQUE REFERENCES customers (id),
  ADD CONSTRAINT users_customer_link CHECK ((role = 'customer') = (customer_id IS NOT NULL));

CREATE TYPE customer_response AS ENUM ('accepted', 'rejected');

ALTER TABLE quotations
  ADD COLUMN customer_response       customer_response,
  ADD COLUMN customer_responded_by   uuid REFERENCES users (id),
  -- Snapshot of the responder's name at the time, so the record stays readable if the user changes.
  ADD COLUMN customer_responded_name text,
  ADD COLUMN customer_responded_at   timestamptz,
  ADD COLUMN customer_comment        text,
  -- Eligible for sales order creation: approved by a manager AND accepted by the customer.
  ADD COLUMN sales_order_eligible    boolean GENERATED ALWAYS AS (
    status = 'approved' AND coalesce(customer_response = 'accepted', false)
  ) STORED,
  -- A response always records who, their name and when.
  ADD CONSTRAINT quotation_customer_response_complete CHECK (
    (customer_response IS NOT NULL) = (
      customer_responded_by IS NOT NULL
      AND customer_responded_name IS NOT NULL
      AND customer_responded_at IS NOT NULL
    )
  ),
  -- Customers only respond to quotations a manager has approved.
  ADD CONSTRAINT quotation_response_only_when_approved CHECK (
    customer_response IS NULL OR status = 'approved'
  );

CREATE INDEX quotations_customer_id_idx ON quotations (customer_id);
