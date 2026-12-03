-- Customer chat: free-text messages between a Silal sales user and a customer.
-- One thread per customer. Adds a new table only; no existing table is changed.

CREATE TABLE customer_messages (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id    uuid NOT NULL REFERENCES customers (id),
  sender_user_id uuid NOT NULL REFERENCES users (id),
  -- 'user' = a Silal sales user writing to the customer; 'customer' = the customer replying.
  sender_role    text NOT NULL CHECK (sender_role IN ('user', 'customer')),
  -- Snapshot of the sender's name so the thread stays readable if the login changes.
  sender_name    text NOT NULL,
  body           text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX customer_messages_thread_idx ON customer_messages (customer_id, created_at);
