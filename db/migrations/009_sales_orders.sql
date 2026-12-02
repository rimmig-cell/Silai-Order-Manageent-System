-- Step 6: sales orders. Created automatically when a customer accepts a quotation, then sent to a
-- Manager for approval. Money is integer fils. Cost and margin are snapshots taken at creation.

CREATE TYPE sales_order_status AS ENUM ('draft', 'pending_approval', 'approved', 'rejected', 'paid');

CREATE TYPE order_event_type AS ENUM (
  'created',
  'sent_for_approval',
  'approved',
  'rejected',
  'payment_submitted',
  'payment_verified',
  'payment_rejected',
  'paid'
);

CREATE SEQUENCE sales_order_number_seq START 1001;

CREATE TABLE sales_orders (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number               text NOT NULL UNIQUE DEFAULT (
    'SO-' || to_char(now() AT TIME ZONE 'Asia/Dubai', 'YYYY') || '-'
    || lpad(nextval('sales_order_number_seq')::text, 4, '0')
  ),
  -- One sales order per quotation: accepting twice can never create a duplicate.
  quotation_id         uuid NOT NULL UNIQUE REFERENCES quotations (id),
  customer_id          uuid NOT NULL REFERENCES customers (id),
  delivery_method      text NOT NULL REFERENCES delivery_methods (code),
  status               sales_order_status NOT NULL DEFAULT 'draft',
  subtotal_fils        integer NOT NULL CHECK (subtotal_fils >= 0),
  delivery_charge_fils integer NOT NULL CHECK (delivery_charge_fils >= 0),
  vat_fils             integer NOT NULL CHECK (vat_fils >= 0),
  total_fils           integer NOT NULL CHECK (total_fils >= 0),
  -- Gross margin on goods: subtotal minus product cost (delivery and VAT are excluded).
  cost_total_fils      integer NOT NULL CHECK (cost_total_fils >= 0),
  gross_margin_fils    integer NOT NULL,
  gross_margin_bps     integer NOT NULL,
  decided_by           uuid REFERENCES users (id),
  decided_at           timestamptz,
  decision_comment     text,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT order_decision_complete CHECK (
    (status IN ('approved', 'rejected', 'paid')) = (decided_by IS NOT NULL AND decided_at IS NOT NULL)
  ),
  CONSTRAINT order_rejection_has_comment CHECK (
    status <> 'rejected' OR (decision_comment IS NOT NULL AND length(trim(decision_comment)) > 0)
  )
);

CREATE INDEX sales_orders_customer_id_idx ON sales_orders (customer_id);
CREATE INDEX sales_orders_status_idx ON sales_orders (status);

CREATE TABLE sales_order_items (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_order_id  uuid NOT NULL REFERENCES sales_orders (id) ON DELETE CASCADE,
  product_id      uuid NOT NULL REFERENCES products (id),
  position        smallint NOT NULL,
  sku             text NOT NULL,
  name            text NOT NULL,
  unit            text NOT NULL,
  quantity        integer NOT NULL CHECK (quantity > 0),
  unit_price_fils integer NOT NULL CHECK (unit_price_fils >= 0),
  unit_cost_fils  integer NOT NULL CHECK (unit_cost_fils >= 0),
  line_total_fils integer NOT NULL CHECK (line_total_fils >= 0),
  line_cost_fils  integer NOT NULL CHECK (line_cost_fils >= 0)
);

CREATE INDEX sales_order_items_order_idx ON sales_order_items (sales_order_id);

-- Approval / payment history. Append-only: rows are only ever inserted.
CREATE TABLE sales_order_events (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_order_id uuid NOT NULL REFERENCES sales_orders (id) ON DELETE CASCADE,
  event          order_event_type NOT NULL,
  actor_id       uuid REFERENCES users (id),
  actor_name     text NOT NULL,
  actor_role     text NOT NULL,
  comment        text,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX sales_order_events_order_idx ON sales_order_events (sales_order_id, created_at);

-- Backfill: quotations already accepted by a customer before this step get their sales order now.
INSERT INTO sales_orders (
  quotation_id, customer_id, delivery_method, status, subtotal_fils, delivery_charge_fils,
  vat_fils, total_fils, cost_total_fils, gross_margin_fils, gross_margin_bps
)
SELECT q.id, q.customer_id, q.delivery_method, 'pending_approval', q.subtotal_fils,
       q.delivery_charge_fils, q.vat_fils, q.total_fils, c.cost, q.subtotal_fils - c.cost,
       CASE WHEN q.subtotal_fils > 0
            THEN round((q.subtotal_fils - c.cost) * 10000.0 / q.subtotal_fils)::int
            ELSE 0 END
  FROM quotations q
 CROSS JOIN LATERAL (
   SELECT coalesce(sum(qi.quantity::bigint * p.cost_price_fils), 0)::int AS cost
     FROM quotation_items qi JOIN products p ON p.id = qi.product_id
    WHERE qi.quotation_id = q.id
 ) c
 WHERE q.sales_order_eligible;

INSERT INTO sales_order_items (
  sales_order_id, product_id, position, sku, name, unit, quantity,
  unit_price_fils, unit_cost_fils, line_total_fils, line_cost_fils
)
SELECT so.id, qi.product_id, qi.position, qi.sku, qi.name, qi.unit, qi.quantity,
       qi.unit_price_fils, p.cost_price_fils, qi.line_total_fils, qi.quantity * p.cost_price_fils
  FROM sales_orders so
  JOIN quotation_items qi ON qi.quotation_id = so.quotation_id
  JOIN products p ON p.id = qi.product_id;

INSERT INTO sales_order_events (sales_order_id, event, actor_id, actor_name, actor_role, comment)
SELECT so.id, 'created', q.customer_responded_by, coalesce(q.customer_responded_name, 'Customer'),
       'customer', 'Sales order created from accepted quotation ' || q.number
  FROM sales_orders so JOIN quotations q ON q.id = so.quotation_id;

INSERT INTO sales_order_events (sales_order_id, event, actor_name, actor_role, comment)
SELECT so.id, 'sent_for_approval', 'System', 'system', 'Sent to the Manager for approval'
  FROM sales_orders so;
