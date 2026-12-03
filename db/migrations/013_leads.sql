-- Sales leads (prospective customers) for the User portal.
-- Stages: new -> in_progress -> qualified | disqualified. Qualifying creates a customer record.
-- Adds new objects only; no existing table is changed.

CREATE SEQUENCE lead_number_seq START 1001;

CREATE TABLE leads (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number            text NOT NULL UNIQUE DEFAULT (
    'LD-' || to_char(now() AT TIME ZONE 'Asia/Dubai', 'YYYY') || '-'
    || lpad(nextval('lead_number_seq')::text, 4, '0')
  ),
  status            text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'in_progress', 'qualified', 'disqualified')),
  source            text NOT NULL,
  customer_type     customer_type NOT NULL,
  name              text NOT NULL,
  contact_person    text NOT NULL,
  phone             text NOT NULL,
  -- Digits only, in international form, so "050 123 4567" and "+971 50 123 4567" match.
  phone_normalized  text NOT NULL,
  email             text,
  farm_name         text,
  emirate           text NOT NULL,
  location          text,
  farm_size_ha      numeric(8, 2) CHECK (farm_size_ha IS NULL OR farm_size_ha >= 0),
  crops             text,
  notes             text,
  disqualify_reason text,
  -- The customer record created when the lead was qualified.
  customer_id       uuid UNIQUE REFERENCES customers (id),
  created_by        uuid NOT NULL REFERENCES users (id),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT lead_qualified_has_customer CHECK ((status = 'qualified') = (customer_id IS NOT NULL)),
  CONSTRAINT lead_disqualified_has_reason CHECK (
    (status = 'disqualified') = (disqualify_reason IS NOT NULL)
  )
);

-- Backstop for the duplicate check: only one OPEN lead per phone number and per email.
CREATE UNIQUE INDEX leads_open_phone_idx ON leads (phone_normalized)
  WHERE status IN ('new', 'in_progress');
CREATE UNIQUE INDEX leads_open_email_idx ON leads (lower(email))
  WHERE status IN ('new', 'in_progress') AND email IS NOT NULL;
CREATE INDEX leads_created_by_idx ON leads (created_by, created_at DESC);

-- Append-only record of every stage change.
CREATE TABLE lead_events (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id       uuid NOT NULL REFERENCES leads (id) ON DELETE CASCADE,
  from_status   text,
  to_status     text NOT NULL,
  actor_user_id uuid NOT NULL REFERENCES users (id),
  actor_name    text NOT NULL,
  note          text,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX lead_events_lead_idx ON lead_events (lead_id, created_at);
