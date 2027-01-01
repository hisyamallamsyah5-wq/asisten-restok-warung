
"""Tes integrasi login empat peran (Tugas S5a)."""

from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.auth import hash_password
from app.database import transaksi
from app.main import app
from scripts.data_seed import buat_data_seed


DATA = buat_data_seed(42)
PASSWORD_TES = "PasswordTes123"


@pytest.fixture(
    params=["pemilik", "kasir", "penyalur", "pengelola"]
)
def akun_tes(request, warung_b):
    peran = request.param
    email = f"login-{uuid4().hex}@example.com"

    warung_id = (
        warung_b
        if peran in ("pemilik", "kasir")
        else None
    )

    penyalur_id = (
        str(DATA["penyalur"][0]["id"])
        if peran == "penyalur"
        else None
    )

    with transaksi() as conn:
        conn.execute(
            text("""
                INSERT INTO pengguna (
                    email,
                    hash_password,
                    peran,
                    warung_id,
                    penyalur_id
                )
                VALUES (
                    :email,
                    :hash_password,
                    :peran,
                    :warung_id,
                    :penyalur_id
                )
            """),
            {
                "email": email,
                "hash_password": hash_password(PASSWORD_TES),
                "peran": peran,
                "warung_id": warung_id,
                "penyalur_id": penyalur_id,
            },
        )

    try:
        yield {
            "email": email,
            "password": PASSWORD_TES,
            "peran": peran,
            "warung_id": warung_id,
            "penyalur_id": penyalur_id,
        }

    finally:
        with transaksi() as conn:
            conn.execute(
                text("""
                    DELETE FROM pengguna
                    WHERE email = :email
                """),
                {"email": email},
            )


def test_login_database(akun_tes):
    client = TestClient(app)

    respons = client.post(
        "/api/auth/login",
        json={
            "email": akun_tes["email"],
            "password": akun_tes["password"],
        },
    )

    assert respons.status_code == 200

    sesi = respons.json()

    assert sesi["email"] == akun_tes["email"]
    assert sesi["peran"] == akun_tes["peran"]
    assert sesi["warung_id"] == akun_tes["warung_id"]
    assert sesi["penyalur_id"] == akun_tes["penyalur_id"]
    assert "sesi" in respons.cookies

    saya = client.get("/api/auth/saya")

    assert saya.status_code == 200
    assert saya.json() == sesi


def test_password_salah_database(akun_tes):
    client = TestClient(app)

    respons = client.post(
        "/api/auth/login",
        json={
            "email": akun_tes["email"],
            "password": "PasswordSalah123",
        },
    )

    assert respons.status_code == 401

    assert respons.json() == {
        "error": "Email atau password salah"
    }

    assert "sesi" not in respons.cookies


def test_cookie_secure_https(akun_tes):
    client = TestClient(
        app,
        base_url="https://testserver",
    )

    respons = client.post(
        "/api/auth/login",
        json={
            "email": akun_tes["email"],
            "password": akun_tes["password"],
        },
    )

    assert respons.status_code == 200

    cookie = respons.headers["set-cookie"].lower()

    assert "secure" in cookie
    assert "httponly" in cookie
    assert "samesite=lax" in cookie
    assert "max-age=604800" in cookie
