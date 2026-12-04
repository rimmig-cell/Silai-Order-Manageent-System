-- Additional contact people for a customer, added by the sales team. The main contact stays on the
-- customer record. Adds a new table only; no existing table is changed.

CREATE TABLE customer_contacts (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id      uuid NOT NULL REFERENCES customers (id),
  name             text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  role             text,
  phone            text NOT NULL,
  -- Digits only, in international form, so the same number cannot be added twice.
  phone_normalized text NOT NULL,
  email            text,
  language         text CHECK (language IN ('Arabic', 'English', 'Other')),
  created_by       uuid NOT NULL REFERENCES users (id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, phone_normalized)
);
