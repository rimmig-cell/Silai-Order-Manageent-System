-- Sales team hierarchy: each sales user reports to a manager, and each customer belongs to one
-- sales user. Adds new tables only; no existing table or row is changed.

CREATE TABLE staff_profiles (
  user_id    uuid PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  manager_id uuid NOT NULL REFERENCES users (id),
  phone      text,
  job_title  text,
  created_by uuid REFERENCES users (id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT not_own_manager CHECK (user_id <> manager_id)
);

CREATE TABLE customer_owners (
  customer_id uuid PRIMARY KEY REFERENCES customers (id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES users (id),
  assigned_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX customer_owners_user_idx ON customer_owners (user_id);

-- Existing sales users report to the manager.
INSERT INTO staff_profiles (user_id, manager_id)
SELECT u.id, m.id
  FROM users u
 CROSS JOIN LATERAL (
   SELECT id FROM users WHERE role = 'manager' AND is_active ORDER BY created_at, id LIMIT 1
 ) m
 WHERE u.role = 'user';

-- Existing customers go to the sales user who has dealt with them (the lead's creator, else the
-- latest deal's creator), otherwise to the first sales user.
INSERT INTO customer_owners (customer_id, user_id)
SELECT c.id,
       coalesce(
         (SELECT l.created_by FROM leads l JOIN users u ON u.id = l.created_by
           WHERE l.customer_id = c.id AND u.role = 'user' LIMIT 1),
         (SELECT q.created_by FROM quotations q JOIN users u ON u.id = q.created_by
           WHERE q.customer_id = c.id AND u.role = 'user' ORDER BY q.created_at DESC LIMIT 1),
         first.id
       )
  FROM customers c
 CROSS JOIN LATERAL (
   SELECT id FROM users WHERE role = 'user' ORDER BY created_at, id LIMIT 1
 ) first;
