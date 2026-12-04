-- How far each side of a customer's chat has read, for the delivered / read ticks.
-- 'staff' = the Silal sales team, 'customer' = the customer. Adds a new table only.

CREATE TABLE chat_reads (
  customer_id uuid NOT NULL REFERENCES customers (id),
  side        text NOT NULL CHECK (side IN ('staff', 'customer')),
  read_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (customer_id, side)
);
