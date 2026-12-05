-- Managers report to the Admin. Adds the missing reporting line for existing managers; no existing
-- row is changed.

INSERT INTO staff_profiles (user_id, manager_id)
SELECT u.id, a.id
  FROM users u
 CROSS JOIN LATERAL (
   SELECT id FROM users WHERE role = 'admin' AND is_active ORDER BY created_at, id LIMIT 1
 ) a
 WHERE u.role = 'manager'
ON CONFLICT (user_id) DO NOTHING;
