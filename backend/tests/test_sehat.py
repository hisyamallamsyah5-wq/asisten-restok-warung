"""Tes GET /api/sehat."""
from fastapi.testclient import TestClient

from app.main import app


def test_sehat():
    r = TestClient(app).get("/api/sehat")
    assert r.status_code == 200
    assert r.json() == {"ok": True}
