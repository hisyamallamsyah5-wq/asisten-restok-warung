"""POST /api/auth/daftar, POST /api/auth/daftar-agen (Isam, Tugas S6b), POST /api/auth/login, POST /api/auth/logout, GET /api/auth/saya

POST /api/auth/daftar (Syahla)
POST /api/auth/daftar-agen (Isam, Tugas S6b)
POST /api/auth/login (Syahla)
POST /api/auth/logout (Syahla)
GET /api/auth/saya (Syahla)

Pemilik: Syahla. Lihat Kontrak bersama di dokumen rencana implementasi.
"""
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request,
    Response,
)
from pydantic import BaseModel

from app.auth import (
    butuh_login,
    hapus_cookie,
    pasang_cookie,
    verifikasi_password,
)
from app.db import pengguna
from app.db.warung import daftar_warung
from app.schemas import Sesi


router = APIRouter(
    prefix="/api/auth",
    tags=["Autentikasi"],
)


class DataDaftar(BaseModel):
    nama_warung: str
    wilayah_id: str
    alamat: str
    email: str
    password: str


class DataLogin(BaseModel):
    email: str
    password: str


@router.post(
    "/daftar",
    response_model=Sesi,
    status_code=201,
)
def daftar(
    data: DataDaftar,
    request: Request,
    response: Response,
) -> Sesi:
    """Mendaftarkan warung dan akun pemilik."""

    sesi = daftar_warung(
        nama_warung=data.nama_warung,
        wilayah_id=data.wilayah_id,
        alamat=data.alamat,
        email=data.email,
        password=data.password,
    )

    pasang_cookie(
        response,
        sesi,
        secure=request.url.scheme == "https",
    )

    return sesi


@router.post(
    "/login",
    response_model=Sesi,
)
def login(
    data: DataLogin,
    request: Request,
    response: Response,
) -> Sesi:
    """Login pemilik, kasir, Agen, atau pengelola."""

    akun = pengguna.cari_pengguna(
        data.email.strip().lower()
    )

    if akun is None or not verifikasi_password(
        data.password,
        akun["hash_password"],
    ):
        raise HTTPException(
            status_code=401,
            detail="Email atau password salah",
        )

    if not akun["aktif"]:
        raise HTTPException(
            status_code=403,
            detail="Akun dinonaktifkan",
        )

    sesi = akun["sesi"]

    pasang_cookie(
        response,
        sesi,
        secure=request.url.scheme == "https",
    )

    return sesi


@router.post("/logout")
def logout(
    request: Request,
    response: Response,
    sesi: Sesi = Depends(butuh_login),
) -> dict[str, bool]:
    """Menghapus cookie sesi pengguna."""

    hapus_cookie(
        response,
        secure=request.url.scheme == "https",
    )

    return {"ok": True}


@router.get(
    "/saya",
    response_model=Sesi,
)
def saya(
    sesi: Sesi = Depends(butuh_login),
) -> Sesi:
    """Mengembalikan informasi pengguna aktif."""

    return sesi
