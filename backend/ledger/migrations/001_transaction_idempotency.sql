-- Add the required idempotency key used by LedgerService.create_transaction.
-- Apply once against an existing PostgreSQL database before deploying this branch.

ALTER TABLE transactions ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(128);

-- Backfill existing rows with a deterministic legacy key so the NOT NULL
-- constraint and unique index can be applied safely.
UPDATE transactions
SET idempotency_key = 'legacy-' || id
WHERE idempotency_key IS NULL;

ALTER TABLE transactions ALTER COLUMN idempotency_key SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS ix_transactions_idempotency_key
    ON transactions (idempotency_key);
