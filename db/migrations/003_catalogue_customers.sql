-- Step 2: customers, products (with pricing) and delivery methods.
-- Money is stored as integer fils (1 AED = 100 fils). Never floats.

CREATE TYPE customer_type AS ENUM ('cash', 'contracted_farmer');
CREATE TYPE product_category AS ENUM ('seed', 'seedling');

CREATE SEQUENCE customer_code_seq START 1001;

CREATE TABLE customers (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code           text NOT NULL UNIQUE DEFAULT ('CUS-' || nextval('customer_code_seq')),
  customer_type  customer_type NOT NULL,
  name           text NOT NULL,
  contact_person text,
  phone          text NOT NULL,
  email          text,
  farm_name      text,
  emirate        text NOT NULL,
  location       text,
  farm_size_ha   numeric(8, 2) CHECK (farm_size_ha IS NULL OR farm_size_ha >= 0),
  crops          text,
  is_active      boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE products (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku                         text NOT NULL UNIQUE,
  name                        text NOT NULL,
  category                    product_category NOT NULL,
  unit                        text NOT NULL,
  description                 text,
  cost_price_fils             integer NOT NULL CHECK (cost_price_fils >= 0),
  selling_price_fils          integer NOT NULL CHECK (selling_price_fils >= 0),
  -- Seedlings only: selling price when transport is included (delivery method selects the price).
  selling_price_transport_fils integer CHECK (selling_price_transport_fils >= 0),
  is_active                   boolean NOT NULL DEFAULT true,
  created_at                  timestamptz NOT NULL DEFAULT now(),
  updated_at                  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT seedling_has_transport_price CHECK (
    (category = 'seedling' AND selling_price_transport_fils IS NOT NULL)
    OR (category = 'seed' AND selling_price_transport_fils IS NULL)
  )
);

CREATE TABLE delivery_methods (
  code        text PRIMARY KEY CHECK (code IN ('delivery', 'collection')),
  name        text NOT NULL,
  description text NOT NULL,
  charge_fils integer NOT NULL CHECK (charge_fils >= 0),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

INSERT INTO delivery_methods (code, name, description, charge_fils) VALUES
  ('delivery', 'Delivery to farm', 'Silal delivers to the farm. Seedlings use the with-transport price.', 15000),
  ('collection', 'Collection from Silal centre', 'Customer collects. Seedlings use the without-transport price.', 0);
