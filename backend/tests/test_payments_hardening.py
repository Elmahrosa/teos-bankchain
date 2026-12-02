import logging
from unittest.mock import AsyncMock

from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.api import payments
from backend.core.database import get_db
from backend.core.security import verify_request


USER_ID = "user-a"


def client_for(db=None):
    app = FastAPI()
    app.include_router(payments.router, prefix="/api/v1/payments")
    app.dependency_overrides[get_db] = lambda: db or object()
    app.dependency_overrides[verify_request] = lambda: {"sub": USER_ID, "role": "user"}
    return TestClient(app)


def valid_payload(**overrides):
    values = {
        "amount": "10.00",
        "currency": "USD",
        "memo": "test payment",
        "metadata": {"note": "placeholder"},
    }
    values.update(overrides)
    return values


def test_payment_amount_rejects_zero_negative_and_oversized_values(monkeypatch):
    create = AsyncMock(return_value={"id": "pay-1"})
    monkeypatch.setattr(payments.pi_service, "create_payment", create)
    client = client_for()

    for amount in ("0", "-1", "1000001"):
        response = client.post("/api/v1/payments/pi/create", json=valid_payload(amount=amount))
        assert response.status_code == 422

    create.assert_not_called()


def test_payment_text_fields_and_metadata_are_bounded(monkeypatch):
    create = AsyncMock(return_value={"id": "pay-1"})
    monkeypatch.setattr(payments.pi_service, "create_payment", create)
    client = client_for()

    responses = [
        client.post("/api/v1/payments/pi/create", json=valid_payload(memo="x" * 201)),
        client.post("/api/v1/payments/pi/create", json=valid_payload(currency="X" * 11)),
        client.post(
            "/api/v1/payments/pi/create",
            json=valid_payload(metadata={"blob": "x" * 5000}),
        ),
    ]

    assert [response.status_code for response in responses] == [422, 422, 422]
    create.assert_not_called()


def test_payment_error_response_hides_upstream_detail(monkeypatch, caplog):
    monkeypatch.setattr(
        payments.pi_service,
        "create_payment",
        AsyncMock(side_effect=RuntimeError("upstream detail that must stay server-side")),
    )
    client = client_for()

    with caplog.at_level(logging.ERROR, logger=payments.__name__):
        response = client.post("/api/v1/payments/pi/create", json=valid_payload())

    assert response.status_code == 400
    assert response.json() == {"detail": "Payment could not be created"}
    assert "upstream detail that must stay server-side" not in response.text
    assert "upstream detail that must stay server-side" in caplog.text


def test_fx_conversion_uses_decimal_bounds():
    client = client_for()
    response = client.post(
        "/api/v1/payments/fx/convert",
        json={"amount": "0", "from_currency": "USD", "to_currency": "EGP"},
    )

    assert response.status_code == 422
