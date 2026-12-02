-- Step 3: quotations. Money is integer fils. Dates use the UAE timezone (Asia/Dubai).
-- Approve/reject columns are added in Step 4.

CREATE TYPE quotation_status AS ENUM ('draft', 'submitted', 'approved', 'rejected');

CREATE SEQUENCE quotation_number_seq START 1001;

CREATE TABLE quotations (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number              text NOT NULL UNIQUE DEFAULT (
    'QT-' || to_char(now() AT TIME ZONE 'Asia/Dubai', 'YYYY') || '-'
    || lpad(nextval('quotation_number_seq')::text, 4, '0')
  ),
  customer_id         uuid NOT NULL REFERENCES customers (id),
  created_by          uuid NOT NULL REFERENCES users (id),
  delivery_method     text NOT NULL REFERENCES delivery_methods (code),
  status              quotation_status NOT NULL DEFAULT 'draft',
  issue_date          date NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Dubai')::date),
  -- Business rule: a quotation is valid for 5 days from its issue date.
  valid_until         date GENERATED ALWAYS AS (issue_date + 5) STORED,
  notes               text,
  subtotal_fils       integer NOT NULL CHECK (subtotal_fils >= 0),
  delivery_charge_fils integer NOT NULL CHECK (delivery_charge_fils >= 0),
  vat_fils            integer NOT NULL CHECK (vat_fils >= 0),
  total_fils          integer NOT NULL CHECK (total_fils >= 0),
  submitted_at        timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX quotations_created_by_idx ON quotations (created_by);
CREATE INDEX quotations_status_idx ON quotations (status);

-- Each line keeps a snapshot of the product and price at quotation time, so later
-- catalogue changes never alter an issued quotation.
CREATE TABLE quotation_items (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id    uuid NOT NULL REFERENCES quotations (id) ON DELETE CASCADE,
  product_id      uuid NOT NULL REFERENCES products (id),
  position        smallint NOT NULL,
  sku             text NOT NULL,
  name            text NOT NULL,
  unit            text NOT NULL,
  quantity        integer NOT NULL CHECK (quantity > 0),
  unit_price_fils integer NOT NULL CHECK (unit_price_fils >= 0),
  line_total_fils integer NOT NULL CHECK (line_total_fils >= 0)
);

CREATE INDEX quotation_items_quotation_idx ON quotation_items (quotation_id);
