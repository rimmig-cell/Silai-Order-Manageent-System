-- Step 6/7, part 1: a Finance role (verifies payments). Its own migration because a new enum
-- value cannot be used in the transaction that adds it.

ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'finance';
