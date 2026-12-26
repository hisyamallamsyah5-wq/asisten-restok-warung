"""Konfigurasi database pengujian.

Menjalankan skema dan seed dengan benih 42.
Seluruh pengujian menggunakan DATABASE_URL_TEST.

Pemilik: Syahla.
"""

import os
from pathlib import Path

import pytest
from dotenv import load_dotenv
from sqlalchemy import text
from sqlalchemy.engine import make_url


BACKEND = Path(__file__).resolve().parent.parent

load_dotenv(BACKEND / ".env", override=False)

URL_TES = os.getenv("DATABASE_URL_TEST", "").strip()
URL_UTAMA = os.getenv("DATABASE_URL", "").strip()


def identitas_database(url: str) -> tuple:
    alamat = make_url(url)

    username = alamat.username or ""
    host = alamat.host or ""

    # Supabase session pooler
    if host.endswith(".pooler.supabase.com"):
        return ("supabase", username.rsplit(".", 1)[-1])

    # Supabase direct connection
    if host.startswith("db.") and host.endswith(".supabase.co"):
        return ("supabase", host.split(".")[1])

    return (
        host,
        alamat.port or 5432,
        alamat.database,
    )


if not URL_TES:
    pytest.exit(
        "Isi DATABASE_URL_TEST di backend/.env",
        returncode=1,
    )

if URL_UTAMA:
    if (
        URL_TES == URL_UTAMA
        or identitas_database(URL_TES)
        == identitas_database(URL_UTAMA)
    ):
        pytest.exit(
            "Database tes tidak boleh sama dengan database utama",
            returncode=1,
        )


# Alihkan koneksi sebelum modul aplikasi diimpor.
os.environ["DATABASE_URL"] = URL_TES


from app.database import transaksi  # noqa: E402
from scripts.data_seed import buat_data_seed  # noqa: E402
from scripts.seed import isi_ulang_demo  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def database_tes() -> None:
    """Siapkan skema dan kembalikan data demo ke awal."""

    with transaksi() as conn:
        ada = conn.execute(
            text("SELECT to_regclass('public.wilayah')")
        ).scalar_one()

    if ada is None:
        skema = (
            BACKEND / "migrations" / "001_skema.sql"
        ).read_text(encoding="utf-8")

        with transaksi() as conn:
            conn.connection.driver_connection.execute(
                skema.replace("BEGIN;", "", 1)
                .replace("COMMIT;", "", 1)
            )

    with transaksi() as conn:
        isi_ulang_demo(conn, buat_data_seed(42))


from collections.abc import Iterator
from uuid import uuid4

from app.db.warung import daftar_warung


@pytest.fixture
def warung_a(database_tes) -> str:
    """Mengembalikan ID warung demo dari seed 42."""

    data = buat_data_seed(42)

    return str(data["warung"]["id"])


@pytest.fixture
def warung_b(database_tes) -> Iterator[str]:
    """Membuat warung baru untuk pengujian isolasi."""

    data = buat_data_seed(42)
    identitas = uuid4().hex

    sesi = daftar_warung(
        nama_warung=f"Warung Tes {identitas}",
        wilayah_id=str(data["wilayah"][0]["id"]),
        alamat="Jl. Pengujian",
        email=f"tes-{identitas}@example.com",
        password="PasswordTes123",
    )

    warung_id = sesi.warung_id

    assert warung_id is not None

    try:
        yield warung_id


    finally:
        with transaksi() as conn:
            parameter = {"warung_id": warung_id}

            conn.execute(
                text("""
                    DELETE FROM transaksi
                    WHERE warung_id = :warung_id
                """),
                parameter,
            )

            conn.execute(
                text("""
                    DELETE FROM penomoran_struk
                    WHERE warung_id = :warung_id
                """),
                parameter,
            )

            conn.execute(
                text("""
                    DELETE FROM pengguna
                    WHERE warung_id = :warung_id
                """),
                parameter,
            )

            conn.execute(
                text("""
                    DELETE FROM produk
                    WHERE warung_id = :warung_id
                """),
                parameter,
            )

            conn.execute(
                text("""
                    DELETE FROM warung
                    WHERE id = :warung_id
                """),
                parameter,
            )
@pytest.fixture
def login_tes(warung_b):
    from uuid import uuid4
    from fastapi.testclient import TestClient
    from app.auth import hash_password
    from app.main import app

    emails = []
    clients = []
    password = "PasswordTes123"

    def buat_client(peran="pemilik", warung_id=None):
        email = f"api-{uuid4().hex}@example.com"

        warung_id = (
            warung_id or warung_b
            if peran in ("pemilik", "kasir")
            else None
        )

        penyalur_id = (
            str(buat_data_seed(42)["penyalur"][0]["id"])
            if peran == "penyalur"
            else None
        )

        with transaksi() as conn:
            conn.execute(text("""
                INSERT INTO pengguna (
                    email, hash_password, peran,
                    warung_id, penyalur_id
                )
                VALUES (
                    :email, :hash_password, :peran,
                    :warung_id, :penyalur_id
                )
            """), {
                "email": email,
                "hash_password": hash_password(password),
                "peran": peran,
                "warung_id": warung_id,
                "penyalur_id": penyalur_id,
            })

        emails.append(email)

        client = TestClient(app)
        clients.append(client)

        respons = client.post(
            "/api/auth/login",
            json={
                "email": email,
                "password": password,
            },
        )

        assert respons.status_code == 200, respons.text
        assert "sesi" in respons.cookies

        return client

    try:
        yield buat_client

    finally:
        for client in clients:
            client.close()

        with transaksi() as conn:
            for email in emails:
                conn.execute(
                    text("DELETE FROM pengguna WHERE email = :email"),
                    {"email": email},
                )
