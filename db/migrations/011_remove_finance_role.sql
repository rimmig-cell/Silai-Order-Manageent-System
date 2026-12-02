-- The separate Finance portal was removed: the Manager now reviews payments.
-- Remove any Finance demo login that nothing refers to. (PostgreSQL cannot drop a single value
-- from an enum, so the 'finance' label stays in user_role but is no longer used or accepted by
-- the app.)

DELETE FROM users u
 WHERE u.role::text = 'finance'
   AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.verified_by = u.id OR p.submitted_by = u.id)
   AND NOT EXISTS (SELECT 1 FROM sales_order_events e WHERE e.actor_id = u.id);
