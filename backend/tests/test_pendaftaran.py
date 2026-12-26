
"""Tes integrasi pendaftaran warung (Tugas S5a)."""

from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.database import transaksi
from app.db.pengguna import cari_pengguna
from app.main import app
from scripts.data_seed import buat_data_seed


DATA = buat_data_seed(42)


@pytest.fixture
def data_daftar():
    identitas = uuid4().hex

    data = {
        "nama_warung": f"Warung Tes {identitas}",
        "wilayah_id": str(DATA["wilayah"][0]["id"]),
        "alamat": "Jl. Pengujian",
        "email": f"tes-{identitas}@example.com",
        "password": "PasswordTes123",
    }

    try:
        yield data

    finally:
        with transaksi() as conn:
            parameter = {
                "nama": data["nama_warung"],
                "email": data["email"],
            }

            conn.execute(
                text("""
                    DELETE FROM pengguna
                    WHERE email = :email
                    AND warung_id IN (
                        SELECT id FROM warung
                        WHERE nama = :nama
                    )
                """),
                parameter,
            )

            conn.execute(
                text("""
                    DELETE FROM warung
                    WHERE nama = :nama
                """),
                parameter,
            )


def test_daftar_warung_berhasil(data_daftar):
    client = TestClient(app)

    respons = client.post(
        "/api/auth/daftar",
        json=data_daftar,
    )

    assert respons.status_code == 201

    sesi = respons.json()

    assert sesi["email"] == data_daftar["email"]
    assert sesi["peran"] == "pemilik"
    assert sesi["warung_id"] is not None
    assert sesi["demo"] is False
    assert "sesi" in respons.cookies

    akun = cari_pengguna(data_daftar["email"])

    assert akun is not None
    assert akun["aktif"] is True
    assert akun["hash_password"] != data_daftar["password"]

    with transaksi() as conn:
        jumlah = conn.execute(
            text("""
                SELECT COUNT(*)
                FROM produk
                WHERE warung_id = :warung_id
            """),
            {"warung_id": sesi["warung_id"]},
        ).scalar_one()

    assert jumlah == 0

    # Cookie pendaftaran langsung dapat digunakan.
    saya = client.get("/api/auth/saya")

    assert saya.status_code == 200
    assert saya.json()["warung_id"] == sesi["warung_id"]

    # Login ulang menggunakan akun asli PostgreSQL.
    client.post("/api/auth/logout")

    login = client.post(
        "/api/auth/login",
        json={
            "email": data_daftar["email"],
            "password": data_daftar["password"],
        },
    )

    assert login.status_code == 200
    assert login.json()["warung_id"] == sesi["warung_id"]


def test_email_duplikat_rollback(data_daftar):
    client = TestClient(app)

    pertama = client.post(
        "/api/auth/daftar",
        json=data_daftar,
    )

    assert pertama.status_code == 201

    kedua = client.post(
        "/api/auth/daftar",
        json=data_daftar,
    )

    assert kedua.status_code == 409
    assert kedua.json() == {
        "error": "Email sudah terdaftar"
    }

    with transaksi() as conn:
        jumlah = conn.execute(
            text("""
                SELECT COUNT(*)
                FROM warung
                WHERE nama = :nama
            """),
            {"nama": data_daftar["nama_warung"]},
        ).scalar_one()

    # Pendaftaran kedua tidak boleh meninggalkan warung yatim.
    assert jumlah == 1


@pytest.mark.parametrize(
    "kolom,nilai",
    [
        ("password", "1234567"),
        ("email", "email-tidak-valid"),
        ("nama_warung", ""),
        ("alamat", ""),
        ("wilayah_id", "bukan-uuid"),
    ],
)
def test_pendaftaran_tidak_valid(
    data_daftar,
    kolom,
    nilai,
):
    client = TestClient(app)

    data = {
        **data_daftar,
        kolom: nilai,
    }

    respons = client.post(
        "/api/auth/daftar",
        json=data,
    )

    assert respons.status_code == 400
    assert "error" in respons.json()
    assert "sesi" not in respons.cookies


def test_warung_id_request_diabaikan(
    data_daftar,
    warung_a,
):
    client = TestClient(app)

    respons = client.post(
        "/api/auth/daftar",
        json={
            **data_daftar,
            "warung_id": warung_a,
        },
    )

    assert respons.status_code == 201

    sesi = respons.json()

    assert sesi["warung_id"] != warung_a

    akun = cari_pengguna(data_daftar["email"])

    assert akun is not None
    assert akun["sesi"].warung_id == sesi["warung_id"]


def test_fixture_dua_warung(warung_a, warung_b):
    assert warung_a != warung_b

    with transaksi() as conn:
        jumlah_a = conn.execute(
            text("""
                SELECT COUNT(*)
                FROM produk
                WHERE warung_id = :warung_id
            """),
            {"warung_id": warung_a},
        ).scalar_one()

        jumlah_b = conn.execute(
            text("""
                SELECT COUNT(*)
                FROM produk
                WHERE warung_id = :warung_id
            """),
            {"warung_id": warung_b},
        ).scalar_one()

    assert jumlah_a == 25
    assert jumlah_b == 0
