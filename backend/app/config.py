"""Membaca environment variable dari backend/.env.

Pemilik: Syahla. Lihat Kontrak bersama di dokumen rencana implementasi.
"""
import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv


# Menentukan lokasi folder backend.
BASE_DIR = Path(__file__).resolve().parent.parent

# Membaca file .env tanpa menimpa environment variable yang sudah ada.
load_dotenv(BASE_DIR / ".env", override=False)


@dataclass(frozen=True, repr=False)
class Konfigurasi:
    DATABASE_URL: str
    DATABASE_URL_TEST: str
    GEMINI_API_KEY: str
    GEMINI_MODEL: str
    RESEND_API_KEY: str
    EMAIL_PENGIRIM: str
    EMAIL_PENYALUR_TIRUAN: str
    SESSION_SECRET: str
    PASSWORD_DEMO_KASIR: str
    PASSWORD_DEMO_PEMILIK: str
    PASSWORD_DEMO_PENYALUR: str
    PASSWORD_PENGELOLA: str
    BATAS_RUN_HARIAN: int


def baca_konfigurasi() -> Konfigurasi:
    """Mengambil konfigurasi dari environment variable."""

    return Konfigurasi(
        DATABASE_URL=os.getenv("DATABASE_URL", ""),
        DATABASE_URL_TEST=os.getenv("DATABASE_URL_TEST", ""),
        GEMINI_API_KEY=os.getenv("GEMINI_API_KEY", ""),
        GEMINI_MODEL=os.getenv("GEMINI_MODEL", ""),
        RESEND_API_KEY=os.getenv("RESEND_API_KEY", ""),
        EMAIL_PENGIRIM=os.getenv("EMAIL_PENGIRIM", ""),
        EMAIL_PENYALUR_TIRUAN=os.getenv(
            "EMAIL_PENYALUR_TIRUAN", ""
        ),
        SESSION_SECRET=os.getenv("SESSION_SECRET", ""),
        PASSWORD_DEMO_KASIR=os.getenv(
            "PASSWORD_DEMO_KASIR", ""
        ),
        PASSWORD_DEMO_PEMILIK=os.getenv(
            "PASSWORD_DEMO_PEMILIK", ""
        ),
        PASSWORD_DEMO_PENYALUR=os.getenv(
            "PASSWORD_DEMO_PENYALUR", ""
        ),
        PASSWORD_PENGELOLA=os.getenv(
            "PASSWORD_PENGELOLA", ""
        ),
        BATAS_RUN_HARIAN=int(
            os.getenv("BATAS_RUN_HARIAN", "20")
        ),
    )


# Konfigurasi utama yang digunakan modul backend lainnya.
konfigurasi = baca_konfigurasi()