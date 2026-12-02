-- Customer Portal, part 1: a fourth role. (Kept in its own migration because a new enum value
-- cannot be used in the same transaction that adds it.)

ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'customer';
