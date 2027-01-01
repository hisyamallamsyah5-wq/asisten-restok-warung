
"""Tes endpoint daftar wilayah (Tugas S5a)."""

from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_daftar_wilayah_publik():
    respons = client.get("/api/wilayah")

    assert respons.status_code == 200

    data = respons.json()

    assert isinstance(data, list)
    assert len(data) > 0

    assert all(
        "id" in wilayah and "nama" in wilayah
        for wilayah in data
    )

    nama = [wilayah["nama"] for wilayah in data]

    assert nama == sorted(nama)
