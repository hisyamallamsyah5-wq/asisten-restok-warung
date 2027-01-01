"""Tes integrasi endpoint laporan (Tugas S3)."""

from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.database import transaksi
from app.db.laporan import simpan_laporan
from app.main import app


@pytest.fixture
def laporan_api(warung_a, warung_b):
    run_a = str(uuid4())
    run_b = str(uuid4())

    parameter = {
        "run_a": run_a,
        "run_b": run_b,
        "warung_a": warung_a,
        "warung_b": warung_b,
    }

    with transaksi() as conn:
        conn.execute(
            text("""
                INSERT INTO run_agen (
                    id, warung_id, perintah
                )
                VALUES
                    (:run_a, :warung_a, 'Tes laporan A'),
                    (:run_b, :warung_b, 'Tes laporan B')
            """),
            parameter,
        )

    try:
        laporan_a = simpan_laporan(
            warung_a,
            run_a,
            "2026-12-01",
            "2026-12-07",
            "Isi laporan warung A",
        )

        laporan_b = simpan_laporan(
            warung_b,
            run_b,
            "2026-12-01",
            "2026-12-07",
            "Isi laporan warung B",
        )

        yield {
            "a": laporan_a["id"],
            "b": laporan_b["id"],
        }

    finally:
        with transaksi() as conn:
            conn.execute(
                text("""
                    DELETE FROM laporan
                    WHERE run_id IN (:run_a, :run_b)
                """),
                parameter,
            )

            conn.execute(
                text("""
                    DELETE FROM run_agen
                    WHERE id IN (:run_a, :run_b)
                """),
                parameter,
            )


def test_daftar_laporan_api(login_tes, laporan_api):
    client = login_tes("pemilik")

    respons = client.get("/api/laporan")

    assert respons.status_code == 200

    hasil = respons.json()

    assert len(hasil) == 1
    assert hasil[0]["id"] == laporan_api["b"]

    assert set(hasil[0]) == {
        "id",
        "periode_mulai",
        "periode_selesai",
        "dibuat_pada",
    }


def test_detail_laporan_api(login_tes, laporan_api):
    client = login_tes("pemilik")

    respons = client.get(
        f"/api/laporan/{laporan_api['b']}"
    )

    assert respons.status_code == 200

    hasil = respons.json()

    assert hasil["id"] == laporan_api["b"]
    assert hasil["isi"] == "Isi laporan warung B"


def test_detail_laporan_antarwarung(
    login_tes, laporan_api
):
    client = login_tes("pemilik")

    respons = client.get(
        f"/api/laporan/{laporan_api['a']}"
    )

    assert respons.status_code == 404
    assert respons.json() == {
        "error": "Laporan tidak ditemukan"
    }


@pytest.mark.parametrize(
    "laporan_id",
    [str(uuid4()), "id-salah"],
)
def test_laporan_api_tidak_ditemukan(
    login_tes, laporan_id
):
    client = login_tes("pemilik")

    respons = client.get(
        f"/api/laporan/{laporan_id}"
    )

    assert respons.status_code == 404


@pytest.mark.parametrize(
    "path",
    [
        "/api/laporan",
        f"/api/laporan/{uuid4()}",
    ],
)
def test_laporan_tanpa_login(path):
    client = TestClient(app)

    respons = client.get(path)

    assert respons.status_code == 401


@pytest.mark.parametrize(
    "peran",
    ["kasir", "penyalur", "pengelola"],
)
@pytest.mark.parametrize(
    "path",
    [
        "/api/laporan",
        f"/api/laporan/{uuid4()}",
    ],
)
def test_laporan_bukan_pemilik(
    login_tes, peran, path
):
    client = login_tes(peran)

    respons = client.get(path)

    assert respons.status_code == 403


def test_daftar_laporan_kosong(login_tes):
    client = login_tes("pemilik")

    respons = client.get("/api/laporan")

    assert respons.status_code == 200
    assert respons.json() == []