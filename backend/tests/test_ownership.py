from datetime import datetime
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.api import ledger, payments
from backend.core.database import get_db
from backend.core.security import verify_request
from backend.ledger.service import IdempotencyConflict


USER_A = "user-a"


@pytest.fixture
def db():
    return object()


def client_for(router, prefix, db):
    app = FastAPI()
    app.include_router(router, prefix=prefix)
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[verify_request] = lambda: {"sub": USER_A, "role": "user"}
    return TestClient(app)


def account(user_id=USER_A, account_id="acct-1"):
    return SimpleNamespace(
        id=account_id,
        user_id=user_id,
        account_type="custodial",
        currency="USD",
        balance=0,
        status="active",
        created_at=datetime.utcnow(),
    )


def transaction(account_id="acct-1"):
    return SimpleNamespace(
        id="txn-1",
        account_id=account_id,
        type="credit",
        status="pending",
        amount=1,
        currency="USD",
        created_at=datetime.utcnow(),
    )


def test_create_account_cannot_target_another_user(monkeypatch, db):
    create = AsyncMock(return_value=account())
    monkeypatch.setattr(ledger.LedgerService, "create_account", create)
    client = client_for(ledger.router, "/api/v1/ledger", db)

    response = client.post(
        "/api/v1/ledger/accounts",
        json={"user_id": "user-b", "account_type": "custodial", "currency": "USD"},
    )

    assert response.status_code == 403
    create.assert_not_called()


def test_account_read_is_owner_scoped(monkeypatch, db):
    get_account = AsyncMock(side_effect=[account(user_id="user-b"), account()])
    monkeypatch.setattr(ledger.LedgerService, "get_account", get_account)
    client = client_for(ledger.router, "/api/v1/ledger", db)

    denied = client.get("/api/v1/ledger/accounts/acct-1")
    allowed = client.get("/api/v1/ledger/accounts/acct-1")

    assert denied.status_code == 404
    assert allowed.status_code == 200
    assert allowed.json()["user_id"] == USER_A


def test_transaction_requires_owned_account(monkeypatch, db):
    create = AsyncMock(return_value=transaction())
    monkeypatch.setattr(
        ledger.LedgerService,
        "get_account",
        AsyncMock(side_effect=[account(user_id="user-b"), account()]),
    )
    monkeypatch.setattr(ledger.LedgerService, "create_transaction", create)
    client = client_for(ledger.router, "/api/v1/ledger", db)
    payload = {
        "account_id": "acct-1",
        "type": "credit",
        "amount": 1,
        "currency": "USD",
        "idempotency_key": "idem-test-transaction-1",
    }

    denied = client.post("/api/v1/ledger/transactions", json=payload)
    allowed = client.post("/api/v1/ledger/transactions", json=payload)

    assert denied.status_code == 404
    assert create.call_count == 1
    assert allowed.status_code == 200


def test_transaction_idempotency_conflict_returns_409(monkeypatch, db):
    monkeypatch.setattr(ledger.LedgerService, "get_account", AsyncMock(return_value=account()))
    monkeypatch.setattr(
        ledger.LedgerService,
        "create_transaction",
        AsyncMock(side_effect=IdempotencyConflict("Idempotency key already used")),
    )
    client = client_for(ledger.router, "/api/v1/ledger", db)
    payload = {
        "account_id": "acct-1",
        "type": "credit",
        "amount": 1,
        "currency": "USD",
        "idempotency_key": "idem-test-transaction-1",
    }

    response = client.post("/api/v1/ledger/transactions", json=payload)

    assert response.status_code == 409


def test_payment_creation_stamps_authenticated_owner(monkeypatch, db):
    create = AsyncMock(return_value={"id": "pay-1"})
    monkeypatch.setattr(payments.pi_service, "create_payment", create)
    client = client_for(payments.router, "/api/v1/payments", db)

    response = client.post(
        "/api/v1/payments/pi/create",
        json={
            "amount": 1,
            "currency": "USD",
            "memo": "test",
            "metadata": {"user_id": "user-b", "note": "placeholder"},
        },
    )

    assert response.status_code == 200
    assert create.call_args.kwargs["metadata"]["user_id"] == USER_A
    assert create.call_args.kwargs["metadata"]["note"] == "placeholder"


def test_payment_read_is_owner_scoped(monkeypatch, db):
    monkeypatch.setattr(
        payments.pi_service,
        "get_payment",
        AsyncMock(side_effect=[
            {"metadata": {"user_id": "user-b"}},
            {"metadata": {"user_id": USER_A}},
        ]),
    )
    client = client_for(payments.router, "/api/v1/payments", db)

    denied = client.get("/api/v1/payments/pi/pay-1")
    allowed = client.get("/api/v1/payments/pi/pay-1")

    assert denied.status_code == 404
    assert allowed.status_code == 200
