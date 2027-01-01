
"""Tes login dan proteksi endpoint (Tugas S5a)."""

import pytest
from fastapi import HTTPException

from app.auth import buat_token, butuh_login
from app.schemas import Sesi


def test_cookie_lama_akun_nonaktif(monkeypatch):
    sesi = Sesi(
        email="pemilik@example.com",
        peran="pemilik",
        warung_id="warung-tes",
        nama_warung="Warung Tes",
    )

    token = buat_token(sesi)

    monkeypatch.setattr(
        "app.db.pengguna.cari_pengguna",
        lambda email: {
            "sesi": sesi,
            "hash_password": "hash-tiruan",
            "aktif": False,
        },
    )

    with pytest.raises(HTTPException) as error:
        butuh_login(token)

    assert error.value.status_code == 403
    assert error.value.detail == "Akun dinonaktifkan"


from fastapi.testclient import TestClient

from app.main import app


def test_login_password_salah(monkeypatch):
    monkeypatch.setattr(
        "app.db.pengguna.cari_pengguna",
        lambda email: None,
    )

    client = TestClient(app)

    respons = client.post(
        "/api/auth/login",
        json={
            "email": "tes@example.com",
            "password": "passwordsalah",
        },
    )

    assert respons.status_code == 401
    assert respons.json() == {
        "error": "Email atau password salah"
    }


def test_saya_tanpa_cookie():
    client = TestClient(app)

    respons = client.get("/api/auth/saya")

    assert respons.status_code == 401


from app.auth import hash_password, butuh_pemilik


@pytest.mark.parametrize(
    "peran",
    ["pemilik", "kasir", "penyalur", "pengelola"],
)
def test_login_empat_peran(monkeypatch, peran):
    password = "PasswordTes123"

    sesi = Sesi(
        email=f"{peran}@example.com",
        peran=peran,
        warung_id=(
            "warung-tes"
            if peran in ("pemilik", "kasir")
            else None
        ),
        nama_warung=(
            "Warung Tes"
            if peran in ("pemilik", "kasir")
            else None
        ),
        penyalur_id=(
            "penyalur-tes"
            if peran == "penyalur"
            else None
        ),
        nama_penyalur=(
            "Agen Tes"
            if peran == "penyalur"
            else None
        ),
    )

    akun = {
        "sesi": sesi,
        "hash_password": hash_password(password),
        "aktif": True,
    }

    monkeypatch.setattr(
        "app.db.pengguna.cari_pengguna",
        lambda email: akun,
    )

    client = TestClient(app)

    respons = client.post(
        "/api/auth/login",
        json={
            "email": sesi.email,
            "password": password,
        },
    )

    assert respons.status_code == 200
    assert respons.json()["peran"] == peran
    assert "sesi" in respons.cookies

    cookie = respons.headers["set-cookie"].lower()

    assert "httponly" in cookie
    assert "samesite=lax" in cookie
    assert "max-age=604800" in cookie

    respons_saya = client.get("/api/auth/saya")

    assert respons_saya.status_code == 200
    assert respons_saya.json()["peran"] == peran


def test_kasir_ditolak_akses_pemilik():
    sesi = Sesi(
        email="kasir@example.com",
        peran="kasir",
        warung_id="warung-tes",
        nama_warung="Warung Tes",
    )

    with pytest.raises(HTTPException) as error:
        butuh_pemilik(sesi)

    assert error.value.status_code == 403
    assert error.value.detail == "Khusus pemilik"


def test_pemilik_diizinkan():
    sesi = Sesi(
        email="pemilik@example.com",
        peran="pemilik",
        warung_id="warung-tes",
        nama_warung="Warung Tes",
    )

    hasil = butuh_pemilik(sesi)

    assert hasil == sesi


def test_logout_menghapus_cookie(monkeypatch):
    password = "PasswordTes123"

    sesi = Sesi(
        email="pemilik@example.com",
        peran="pemilik",
        warung_id="warung-tes",
        nama_warung="Warung Tes",
    )

    akun = {
        "sesi": sesi,
        "hash_password": hash_password(password),
        "aktif": True,
    }

    monkeypatch.setattr(
        "app.db.pengguna.cari_pengguna",
        lambda email: akun,
    )

    client = TestClient(app)

    login = client.post(
        "/api/auth/login",
        json={
            "email": sesi.email,
            "password": password,
        },
    )

    assert login.status_code == 200

    respons = client.post("/api/auth/logout")

    assert respons.status_code == 200
    assert respons.json() == {"ok": True}
    assert "sesi" not in client.cookies

    respons_saya = client.get("/api/auth/saya")

    assert respons_saya.status_code == 401
