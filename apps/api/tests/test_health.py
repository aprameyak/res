from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_health_cache_headers():
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"
    assert resp.headers["cache-control"] == "no-store, no-cache, must-revalidate"
