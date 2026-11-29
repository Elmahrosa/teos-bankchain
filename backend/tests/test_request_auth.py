import os
from unittest.mock import AsyncMock

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from backend.api import ledger
from backend.core.database import get_db
from backend.core.security import create_access_token, verify_request


def proxy_headers(user_id="user-a", role="user", key=None):
    return {
        "X-API-Key": key if key is not None else os.environ["BACKEND_API_KEY"],
        "X-Authenticated-User-Id": user_id,
        "X-Authenticated-Role": role,
    }


def test_backend_accepts_server_api_key_with_trusted_identity():
    app = FastAPI()

    @app.get("/whoami")
    async def whoami(current_user: dict = Depends(verify_request)):
        return current_user

    client = TestClient(app)
    response = client.get("/whoami", headers=proxy_headers())

    assert response.status_code == 200
    assert response.json() == {"sub": "user-a", "role": "user"}


def test_backend_rejects_wrong_key_and_invalid_proxy_role():
    app = FastAPI()

    @app.get("/whoami")
    async def whoami(current_user: dict = Depends(verify_request)):
        return current_user

    client = TestClient(app)
    wrong_key = client.get("/whoami", headers=proxy_headers(key="not-the-configured-key"))
    bad_role = client.get("/whoami", headers=proxy_headers(role="superadmin"))

    assert wrong_key.status_code == 401
    assert bad_role.status_code == 401


def test_backend_still_accepts_user_jwt():
    app = FastAPI()

    @app.get("/whoami")
    async def whoami(current_user: dict = Depends(verify_request)):
        return current_user

    token = create_access_token({"sub": "jwt-user", "role": "user"})
    client = TestClient(app)
    response = client.get("/whoami", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 200
    assert response.json()["sub"] == "jwt-user"


def test_proxy_headers_drive_account_scoping(monkeypatch):
    seen = []

    async def fake_get_user_accounts(db, user_id):
        seen.append(user_id)
        return []

    monkeypatch.setattr(ledger.LedgerService, "get_user_accounts", AsyncMock(side_effect=fake_get_user_accounts))
    app = FastAPI()
    app.include_router(ledger.router, prefix="/api/v1/ledger")
    app.dependency_overrides[get_db] = lambda: object()
    client = TestClient(app)

    response = client.get("/api/v1/ledger/accounts", headers=proxy_headers(user_id="proxy-user"))

    assert response.status_code == 200
    assert seen == ["proxy-user"]
