import asyncio
from contextlib import asynccontextmanager
from datetime import datetime
from decimal import Decimal
from types import SimpleNamespace

import pytest
from sqlalchemy.exc import IntegrityError

from backend.ledger.schemas import TransactionCreate
from backend.ledger.service import (
    AccountNotFound,
    IdempotencyConflict,
    InsufficientFunds,
    LedgerService,
    TransactionRejected,
)


USER_ID = "user-a"


class FakeResult:
    def __init__(self, scalar):
        self._scalar = scalar

    def scalar_one_or_none(self):
        return self._scalar


class FakeAsyncSession:
    """Minimal async session that records the transaction boundary and writes."""

    def __init__(self, account=None, transactions=None, flush_error=None):
        self.account = account
        self.transactions = list(transactions or [])
        self.flush_error = flush_error
        self.added = []
        self.begins = 0
        self._in_transaction = False

    def in_transaction(self):
        return self._in_transaction

    @asynccontextmanager
    async def begin(self):
        self._in_transaction = True
        self.begins += 1
        try:
            yield self
        finally:
            self._in_transaction = False

    async def execute(self, statement, *args, **kwargs):
        sql = str(statement)
        if "FROM accounts" in sql:
            return FakeResult(self.account)
        if "FROM transactions" in sql:
            params = statement.compile().params
            requested_user = next(
                (value for key, value in params.items() if key.startswith("user_id")),
                None,
            )
            requested_key = next(
                (value for key, value in params.items() if key.startswith("idempotency_key")),
                None,
            )
            for transaction in self.transactions:
                if (
                    str(transaction.user_id) == str(requested_user)
                    and transaction.idempotency_key == requested_key
                ):
                    return FakeResult(transaction)
            return FakeResult(None)
        raise AssertionError("Unexpected statement issued by the ledger service")

    def add(self, instance):
        self.added.append(instance)

    async def flush(self):
        if self.flush_error is not None:
            raise self.flush_error
        return None


def account(balance="100"):
    return SimpleNamespace(
        id="acct-1",
        user_id=USER_ID,
        currency="USD",
        balance=Decimal(balance),
        updated_at=datetime.utcnow(),
    )


def payload(**overrides):
    values = {
        "account_id": "acct-1",
        "type": "withdrawal",
        "amount": Decimal("10"),
        "currency": "USD",
        "idempotency_key": "idem-ledger-hardening-1",
    }
    values.update(overrides)
    return TransactionCreate(**values)


def test_overdraft_is_rejected_and_balance_unchanged():
    record = account("5")
    db = FakeAsyncSession(account=record)

    with pytest.raises(InsufficientFunds):
        asyncio.run(LedgerService.create_transaction(db, payload(), USER_ID))

    assert record.balance == Decimal("5")
    assert db.added == []
    assert db.begins == 1


def test_negative_amount_is_rejected():
    # Bypass API schema validation to exercise the service's own guard.
    data = SimpleNamespace(
        account_id="acct-1",
        type="withdrawal",
        amount=Decimal("-1"),
        currency="USD",
        idempotency_key="idem-ledger-hardening-2",
        from_address=None,
        to_address=None,
        reference=None,
        metadata=None,
    )
    record = account()
    db = FakeAsyncSession(account=record)

    with pytest.raises(TransactionRejected):
        asyncio.run(LedgerService.create_transaction(db, data, USER_ID))

    assert record.balance == Decimal("100")
    assert db.added == []


def original_transaction(**overrides):
    values = {
        "id": "txn-original",
        "user_id": USER_ID,
        "account_id": "acct-1",
        "type": "withdrawal",
        "amount": Decimal("10"),
        "currency": "USD",
        "idempotency_key": "idem-ledger-hardening-1",
    }
    values.update(overrides)
    return SimpleNamespace(**values)


def test_duplicate_idempotency_key_returns_original_transaction():
    original = original_transaction()
    record = account()
    db = FakeAsyncSession(account=record, transactions=[original])

    result = asyncio.run(LedgerService.create_transaction(db, payload(), USER_ID))

    assert result is original
    assert db.added == []
    assert record.balance == Decimal("100")


def test_same_idempotency_key_with_different_payload_returns_conflict():
    original = original_transaction(amount=Decimal("10"))
    record = account()
    db = FakeAsyncSession(account=record, transactions=[original])

    with pytest.raises(IdempotencyConflict):
        asyncio.run(
            LedgerService.create_transaction(db, payload(amount=Decimal("11")), USER_ID)
        )

    assert db.added == []
    assert record.balance == Decimal("100")


def test_same_idempotency_key_with_different_type_returns_conflict():
    original = original_transaction(type="withdrawal")
    record = account()
    db = FakeAsyncSession(account=record, transactions=[original])

    with pytest.raises(IdempotencyConflict):
        asyncio.run(LedgerService.create_transaction(db, payload(type="deposit"), USER_ID))

    assert db.added == []


def test_same_idempotency_key_with_different_account_returns_conflict():
    original = original_transaction(account_id="acct-1")
    second_account = account()
    second_account.id = "acct-2"
    db = FakeAsyncSession(account=second_account, transactions=[original])

    with pytest.raises(IdempotencyConflict):
        asyncio.run(
            LedgerService.create_transaction(
                db, payload(account_id="acct-2"), USER_ID
            )
        )

    assert db.added == []


def test_same_idempotency_key_with_different_currency_returns_conflict():
    original = original_transaction(currency="USD")
    record = account()
    db = FakeAsyncSession(account=record, transactions=[original])

    with pytest.raises(IdempotencyConflict):
        asyncio.run(LedgerService.create_transaction(db, payload(currency="EUR"), USER_ID))

    assert db.added == []


def test_same_idempotency_key_with_different_destination_returns_conflict():
    original = original_transaction(to_address="G" + "A" * 55)
    record = account()
    db = FakeAsyncSession(account=record, transactions=[original])

    with pytest.raises(IdempotencyConflict):
        asyncio.run(
            LedgerService.create_transaction(
                db,
                payload(to_address="G" + "B" * 55),
                USER_ID,
            )
        )

    assert db.added == []


def test_integrity_error_on_unique_index_returns_conflict():
    record = account()
    duplicate = IntegrityError(
        "INSERT INTO transactions ...",
        {},
        Exception(
            'duplicate key value violates unique constraint "uq_transactions_user_idempotency_key"'
        ),
    )
    db = FakeAsyncSession(account=record, flush_error=duplicate)

    with pytest.raises(IdempotencyConflict):
        asyncio.run(LedgerService.create_transaction(db, payload(), USER_ID))

    assert len(db.added) == 1


def test_transaction_rejects_account_owned_by_another_user():
    record = account()
    record.user_id = "user-b"
    db = FakeAsyncSession(account=record)

    with pytest.raises(AccountNotFound):
        asyncio.run(LedgerService.create_transaction(db, payload(), USER_ID))

    assert db.added == []


def test_user_b_cannot_use_user_a_key_on_user_a_account():
    record = account()
    original = original_transaction()
    db = FakeAsyncSession(account=record, transactions=[original])

    with pytest.raises(AccountNotFound):
        asyncio.run(LedgerService.create_transaction(db, payload(), "user-b"))

    assert db.added == []
    assert record.balance == Decimal("100")


def test_user_b_using_user_a_key_gets_no_data_from_user_a():
    user_b_account = account()
    user_b_account.user_id = "user-b"
    user_b_account.id = "acct-2"
    user_a_transaction = original_transaction()
    db = FakeAsyncSession(account=user_b_account, transactions=[user_a_transaction])

    transaction = asyncio.run(
        LedgerService.create_transaction(
            db,
            payload(account_id="acct-2", idempotency_key="idem-ledger-hardening-1"),
            "user-b",
        )
    )

    # The scoped lookup ignores user A's row and creates a fresh transaction
    # owned by user B; user A's transaction is never returned.
    assert transaction is not user_a_transaction
    assert transaction.account_id == "acct-2"
    assert user_a_transaction.account_id == "acct-1"
    assert user_a_transaction.id == "txn-original"
    assert len(db.added) == 1


def test_debit_updates_balance_and_records_idempotency_key():
    record = account("100")
    db = FakeAsyncSession(account=record)

    transaction = asyncio.run(
        LedgerService.create_transaction(db, payload(amount=Decimal("10.25")), USER_ID)
    )

    assert record.balance == Decimal("89.75")
    assert len(db.added) == 1
    assert transaction.user_id == USER_ID
    assert transaction.amount == Decimal("10.25")
    assert transaction.idempotency_key == "idem-ledger-hardening-1"


def test_transaction_rejects_currency_mismatch():
    record = account()
    db = FakeAsyncSession(account=record)

    with pytest.raises(TransactionRejected):
        asyncio.run(
            LedgerService.create_transaction(db, payload(currency="EUR"), USER_ID)
        )

    assert record.balance == Decimal("100")
    assert db.added == []
