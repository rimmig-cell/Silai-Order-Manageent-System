-- Prices as child records of a product, with their history. One row per price change, holding the
-- old and the new value. Append-only. The price columns on products stay as the current price.

CREATE TYPE product_price_type AS ENUM ('cost', 'selling', 'selling_transport');

CREATE TABLE product_prices (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id      uuid NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  price_type      product_price_type NOT NULL,
  -- NULL old price: the price was set for the first time.
  -- NULL new price: the price no longer applies (a seedling changed to a seed).
  old_price_fils  integer CHECK (old_price_fils >= 0),
  new_price_fils  integer CHECK (new_price_fils >= 0),
  changed_by      uuid REFERENCES users (id),
  changed_by_name text NOT NULL,
  changed_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT price_actually_changed CHECK (old_price_fils IS DISTINCT FROM new_price_fils)
);

CREATE INDEX product_prices_product_idx ON product_prices (product_id, changed_at DESC);

-- Backfill: the prices existing products have today become their first history entry. Changes made
-- before this table existed were never stored and cannot be recovered.
INSERT INTO product_prices (product_id, price_type, new_price_fils, changed_by_name, changed_at)
SELECT p.id, v.price_type::product_price_type, v.fils, 'Opening price', p.updated_at
  FROM products p
 CROSS JOIN LATERAL (VALUES
   ('cost', p.cost_price_fils),
   ('selling', p.selling_price_fils),
   ('selling_transport', p.selling_price_transport_fils)
 ) AS v (price_type, fils)
 WHERE v.fils IS NOT NULL;
