-- Simplify roles to the three portals: admin, user, manager.
-- Only fictional demo users exist at this point, so they are remapped/removed safely.

ALTER TYPE user_role RENAME TO user_role_old;
CREATE TYPE user_role AS ENUM ('admin', 'user', 'manager');

-- Accounts for roles that no longer exist (sessions are removed via ON DELETE CASCADE).
DELETE FROM users WHERE role::text IN ('commercial_head', 'finance_officer');

ALTER TABLE users
  ALTER COLUMN role TYPE user_role
  USING (
    CASE role::text
      WHEN 'sales_executive' THEN 'user'
      WHEN 'sales_manager' THEN 'manager'
      ELSE role::text
    END
  )::user_role;

DROP TYPE user_role_old;

UPDATE users SET email = 'user@demo.silal.example' WHERE email = 'sales@demo.silal.example';
