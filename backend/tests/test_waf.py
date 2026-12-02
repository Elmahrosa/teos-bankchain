from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.security.waf import MAX_BODY_BYTES, WAFMiddleware


def make_client():
    app = FastAPI()
    app.add_middleware(WAFMiddleware)

    @app.get("/echo")
    async def echo(q: str = ""):
        return {"q": q}

    @app.post("/echo")
    async def echo_body(payload: dict):
        return payload

    return TestClient(app)


def test_normal_text_with_equals_and_or_is_allowed():
    client = make_client()

    response = client.get("/echo", params={"q": "price = 10 or 20", "note": "a = b or c"})

    assert response.status_code == 200
    assert response.json()["q"] == "price = 10 or 20"


def test_targeted_injection_and_xss_patterns_are_still_blocked():
    client = make_client()

    sql = client.get("/echo", params={"q": "1 union select password"})
    xss = client.get("/echo", params={"q": "<script>alert(1)</script>"})
    handler = client.get("/echo", params={"q": '<img onerror="alert(1)">'})

    assert sql.status_code == 400
    assert xss.status_code == 400
    assert handler.status_code == 400


def test_oversized_body_is_rejected():
    client = make_client()

    response = client.post(
        "/echo",
        content=b"x" * (MAX_BODY_BYTES + 1),
        headers={"content-type": "application/json"},
    )

    assert response.status_code == 413


def test_backend_json_response_does_not_send_csp():
    client = make_client()

    response = client.get("/echo", params={"q": "hello"})

    assert response.status_code == 200
    assert "content-security-policy" not in response.headers
    assert response.headers["x-content-type-options"] == "nosniff"
