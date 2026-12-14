import pytest
from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_register():
    resp = client.post("/auth/register", json={
        "email": "test@example.com",
        "password": "password123",
        "full_name": "Test User",
    })
    assert resp.status_code == 201
    data = resp.json()
    assert data["user"]["email"] == "test@example.com"
    assert "access_token" in data
    assert "refresh_token" in data


def test_register_duplicate_email():
    client.post("/auth/register", json={"email": "dup@example.com", "password": "password123"})
    resp = client.post("/auth/register", json={"email": "dup@example.com", "password": "password123"})
    assert resp.status_code == 400


def test_login():
    client.post("/auth/register", json={"email": "login@example.com", "password": "password123"})
    resp = client.post("/auth/login", json={"email": "login@example.com", "password": "password123"})
    assert resp.status_code == 200
    assert "access_token" in resp.json()


def test_login_wrong_password():
    client.post("/auth/register", json={"email": "wp@example.com", "password": "password123"})
    resp = client.post("/auth/login", json={"email": "wp@example.com", "password": "wrongpassword"})
    assert resp.status_code == 401


def test_me():
    reg = client.post("/auth/register", json={"email": "me@example.com", "password": "password123"})
    token = reg.json()["access_token"]
    resp = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    assert resp.json()["email"] == "me@example.com"


def test_me_unauthenticated():
    resp = client.get("/auth/me")
    assert resp.status_code == 403


def test_health():
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_login_unknown_email():
    resp = client.post("/auth/login", json={"email": "missing@example.com", "password": "password123"})
    assert resp.status_code == 401


def test_me_malformed_token():
    resp = client.get("/auth/me", headers={"Authorization": "Bearer not-a-jwt"})
    assert resp.status_code == 401
    assert resp.json()["detail"] == "Invalid or expired token"


def test_me_expired_token():
    from datetime import datetime, timedelta

    import jwt

    from app.config import settings

    reg = client.post("/auth/register", json={"email": "expired@example.com", "password": "password123"})
    user_id = reg.json()["user"]["id"]
    token = jwt.encode(
        {"sub": user_id, "exp": datetime.utcnow() - timedelta(minutes=1), "type": "access"},
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
    )
    resp = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 401
    assert resp.json()["detail"] == "Invalid or expired token"


def test_me_refresh_token_rejected():
    from datetime import datetime, timedelta

    import jwt

    from app.config import settings

    reg = client.post("/auth/register", json={"email": "refresh-type@example.com", "password": "password123"})
    user_id = reg.json()["user"]["id"]
    token = jwt.encode(
        {"sub": user_id, "exp": datetime.utcnow() + timedelta(minutes=5), "type": "refresh"},
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
    )
    resp = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 401
