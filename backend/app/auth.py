"""Tes login dan proteksi endpoint (Tugas S5)."""


from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

from fastapi import Cookie, Depends, HTTPException, Response
from pydantic import ValidationError

from app.config import konfigurasi
from app.errors import ValidasiGagal
from app.schemas import Sesi


NAMA_COOKIE = "sesi"
ALGORITMA_JWT = "HS256"
MASA_SESI = 7 * 24 * 60 * 60


def hash_password(password: str) -> str:
    """Mengubah password menjadi hash bcrypt."""

    password_bytes = password.encode("utf-8")

    if len(password) < 8:
        raise ValidasiGagal(
            "Password minimal 8 karakter"
        )

    if len(password_bytes) > 72:
        raise ValidasiGagal(
            "Password terlalu panjang"
        )

    hasil = bcrypt.hashpw(
        password_bytes,
        bcrypt.gensalt(),
    )

    return hasil.decode("utf-8")


def verifikasi_password(
    password: str,
    hash_tersimpan: str,
) -> bool:
    """Memeriksa kecocokan password dengan hash tersimpan."""

    password_bytes = password.encode("utf-8")

    if len(password_bytes) > 72:
        return False

    try:
        return bcrypt.checkpw(
            password_bytes,
            hash_tersimpan.encode("utf-8"),
        )

    except ValueError:
        return False


def buat_token(sesi: Sesi) -> str:
    """Membuat token JWT dengan masa berlaku tujuh hari."""

    if not konfigurasi.SESSION_SECRET:
        raise RuntimeError(
            "SESSION_SECRET belum dikonfigurasi"
        )

    sekarang = datetime.now(timezone.utc)

    payload = sesi.model_dump(mode="json")
    payload["iat"] = sekarang
    payload["exp"] = sekarang + timedelta(days=7)

    return jwt.encode(
        payload,
        konfigurasi.SESSION_SECRET,
        algorithm=ALGORITMA_JWT,
    )


def baca_token(token: str) -> Sesi | None:
    """Memvalidasi token dan mengembalikan data sesi."""

    if not konfigurasi.SESSION_SECRET:
        raise RuntimeError(
            "SESSION_SECRET belum dikonfigurasi"
        )

    try:
        payload = jwt.decode(
            token,
            konfigurasi.SESSION_SECRET,
            algorithms=[ALGORITMA_JWT],
            options={
                "require": ["exp", "iat"],
            },
        )

        return Sesi.model_validate(payload)

    except (jwt.InvalidTokenError, ValidationError):
        return None


def pasang_cookie(
    response: Response,
    sesi: Sesi,
    secure: bool,
) -> None:
    """Memasang cookie autentikasi."""

    response.set_cookie(
        key=NAMA_COOKIE,
        value=buat_token(sesi),
        max_age=MASA_SESI,
        httponly=True,
        secure=secure,
        samesite="lax",
        path="/",
    )


def hapus_cookie(
    response: Response,
    secure: bool,
) -> None:
    """Menghapus cookie autentikasi."""

    response.delete_cookie(
        key=NAMA_COOKIE,
        path="/",
        httponly=True,
        secure=secure,
        samesite="lax",
    )


def butuh_login(
    sesi: str | None = Cookie(default=None),
) -> Sesi:
    """Memastikan sesi valid dan pengguna masih aktif."""

    from app.db.pengguna import cari_pengguna

    if not sesi:
        raise HTTPException(
            status_code=401,
            detail="Belum login",
        )

    hasil = baca_token(sesi)

    if hasil is None:
        raise HTTPException(
            status_code=401,
            detail="Sesi tidak valid atau sudah berakhir",
        )

    pengguna = cari_pengguna(hasil.email)

    if pengguna is None:
        raise HTTPException(
            status_code=401,
            detail="Sesi tidak valid",
        )

    if not pengguna["aktif"]:
        raise HTTPException(
            status_code=403,
            detail="Akun dinonaktifkan",
        )

    return pengguna["sesi"]


def butuh_warung(
    sesi: Sesi = Depends(butuh_login),
) -> Sesi:
    """Khusus pemilik dan kasir."""

    if (
        sesi.peran not in ("pemilik", "kasir")
        or not sesi.warung_id
    ):
        raise HTTPException(
            status_code=403,
            detail="Khusus warung",
        )

    return sesi


def butuh_pemilik(
    sesi: Sesi = Depends(butuh_login),
) -> Sesi:
    """Khusus pemilik warung."""

    if sesi.peran != "pemilik" or not sesi.warung_id:
        raise HTTPException(
            status_code=403,
            detail="Khusus pemilik",
        )

    return sesi


def butuh_penyalur(
    sesi: Sesi = Depends(butuh_login),
) -> Sesi:
    """Khusus Agen."""

    if sesi.peran != "penyalur" or not sesi.penyalur_id:
        raise HTTPException(
            status_code=403,
            detail="Khusus Agen",
        )

    return sesi


def butuh_pengelola(
    sesi: Sesi = Depends(butuh_login),
) -> Sesi:
    """Khusus pengelola."""

    if sesi.peran != "pengelola":
        raise HTTPException(
            status_code=403,
            detail="Khusus pengelola",
        )

    return sesi
