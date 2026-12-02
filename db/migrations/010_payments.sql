-- Step 7: payments, evidence uploads and receipts. Money is integer fils.
--
-- IMPORTANT: no card data is ever stored. The "card" method is a SIMULATED checkout: only the
-- outcome the customer chose (succeeded / declined / insufficient funds) is recorded.

ALTER TYPE order_event_type ADD VALUE IF NOT EXISTS 'payment_failed';

CREATE TYPE payment_method AS ENUM ('card', 'bank_transfer', 'cheque', 'pdc');
CREATE TYPE payment_status AS ENUM ('pending_verification', 'verified', 'rejected', 'failed');

CREATE SEQUENCE payment_number_seq START 1001;
CREATE SEQUENCE receipt_number_seq START 1001;

CREATE TABLE payments (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number          text NOT NULL UNIQUE DEFAULT (
    'PAY-' || to_char(now() AT TIME ZONE 'Asia/Dubai', 'YYYY') || '-'
    || lpad(nextval('payment_number_seq')::text, 4, '0')
  ),
  sales_order_id  uuid NOT NULL REFERENCES sales_orders (id),
  customer_id     uuid NOT NULL REFERENCES customers (id),
  amount_fils     integer NOT NULL CHECK (amount_fils > 0),
  method          payment_method NOT NULL,
  status          payment_status NOT NULL,
  -- Bank transfer reference or cheque number.
  reference       text,
  -- Cheque date (cheque) or post-dated date (PDC).
  cheque_date     date,
  -- Simulated card payments only. 'card_outcome' is the chosen test scenario, never card data.
  simulated       boolean NOT NULL DEFAULT false,
  card_outcome    text CHECK (card_outcome IN ('succeeded', 'declined', 'insufficient_funds')),
  failure_reason  text,
  submitted_by    uuid NOT NULL REFERENCES users (id),
  submitted_at    timestamptz NOT NULL DEFAULT now(),
  -- Set by Finance for bank transfer / cheque / PDC. NULL for a simulated gateway success.
  verified_by     uuid REFERENCES users (id),
  verified_at     timestamptz,
  review_comment  text,
  receipt_number  text UNIQUE,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT card_is_simulated CHECK (
    (method = 'card') = (simulated AND card_outcome IS NOT NULL)
  ),
  CONSTRAINT offline_has_reference CHECK (
    method = 'card' OR (reference IS NOT NULL AND length(trim(reference)) > 0)
  ),
  CONSTRAINT cheque_has_date CHECK (
    method IN ('card', 'bank_transfer') OR cheque_date IS NOT NULL
  ),
  CONSTRAINT verified_is_complete CHECK (
    status <> 'verified'
    OR (verified_at IS NOT NULL AND receipt_number IS NOT NULL AND (method = 'card' OR verified_by IS NOT NULL))
  ),
  CONSTRAINT rejected_has_comment CHECK (
    status <> 'rejected' OR (review_comment IS NOT NULL AND length(trim(review_comment)) > 0)
  ),
  CONSTRAINT failed_is_card_only CHECK (status <> 'failed' OR method = 'card')
);

-- At most ONE live payment per order: a pending or verified payment blocks another attempt.
CREATE UNIQUE INDEX payments_one_live_per_order
  ON payments (sales_order_id) WHERE status IN ('pending_verification', 'verified');

CREATE INDEX payments_customer_id_idx ON payments (customer_id);
CREATE INDEX payments_status_idx ON payments (status);

-- Uploaded proof of payment (PDF / PNG / JPEG), stored in PostgreSQL and served only to people
-- allowed to see the payment.
CREATE TABLE payment_evidence (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id   uuid NOT NULL REFERENCES payments (id) ON DELETE CASCADE,
  filename     text NOT NULL,
  content_type text NOT NULL CHECK (content_type IN ('application/pdf', 'image/png', 'image/jpeg')),
  size_bytes   integer NOT NULL CHECK (size_bytes BETWEEN 1 AND 5242880),
  data         bytea NOT NULL,
  uploaded_by  uuid NOT NULL REFERENCES users (id),
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX payment_evidence_payment_idx ON payment_evidence (payment_id);
