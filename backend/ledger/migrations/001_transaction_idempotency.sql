-- Add the required idempotency key used by LedgerService.create_transaction.
-- The key is scoped to the caller (user_id), so one user's key can never be
-- replayed against another user's ledger data.
-- Apply once against an existing PostgreSQL database before deploying this branch.

ALTER TABLE transactions ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(128);

-- Backfill existing rows with a deterministic legacy key so the NOT NULL
-- constraint and unique index can be applied safely.
UPDATE transactions
SET idempotency_key = 'legacy-' || id
WHERE idempotency_key IS NULL;

ALTER TABLE transactions ALTER COLUMN idempotency_key SET NOT NULL;

-- Denormalize the owning user onto the transaction so idempotency can be
-- scoped per caller and replayed payloads can be compared without a join.
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS user_id VARCHAR;

UPDATE transactions AS t
SET user_id = a.user_id
FROM accounts AS a
WHERE t.account_id = a.id
  AND t.user_id IS NULL;

ALTER TABLE transactions ALTER COLUMN user_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS ix_transactions_user_id
    ON transactions (user_id);

-- Replace the previous global unique index (if the earlier migration revision
-- was already applied) with the caller-scoped pair.
DROP INDEX IF EXISTS ix_transactions_idempotency_key;
DROP INDEX IF EXISTS uq_transactions_account_idempotency_key;

CREATE UNIQUE INDEX IF NOT EXISTS uq_transactions_user_idempotency_key
    ON transactions (user_id, idempotency_key);
