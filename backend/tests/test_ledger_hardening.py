import asyncio
from contextlib import asynccontextmanager
from datetime import datetime
from decimal import Decimal
from types import SimpleNamespace

import pytest

from backend.ledger.schemas import TransactionCreate
from backend.ledger.service import (
    AccountNotFound,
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

    def __init__(self, account=None, existing_transaction=None):
        self.account = account
        self.existing_transaction = existing_transaction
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
            return FakeResult(self.existing_transaction)
        raise AssertionError("Unexpected statement issued by the ledger service")

    def add(self, instance):
        self.added.append(instance)

    async def flush(self):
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


def test_duplicate_idempotency_key_returns_original_transaction():
    original = SimpleNamespace(id="txn-original")
    record = account()
    db = FakeAsyncSession(account=record, existing_transaction=original)

    result = asyncio.run(LedgerService.create_transaction(db, payload(), USER_ID))

    assert result is original
    assert db.added == []
    assert record.balance == Decimal("100")


def test_transaction_rejects_account_owned_by_another_user():
    record = account()
    record.user_id = "user-b"
    db = FakeAsyncSession(account=record)

    with pytest.raises(AccountNotFound):
        asyncio.run(LedgerService.create_transaction(db, payload(), USER_ID))

    assert db.added == []


def test_debit_updates_balance_and_records_idempotency_key():
    record = account("100")
    db = FakeAsyncSession(account=record)

    transaction = asyncio.run(
        LedgerService.create_transaction(db, payload(amount=Decimal("10.25")), USER_ID)
    )

    assert record.balance == Decimal("89.75")
    assert len(db.added) == 1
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
