"""Engine SQLAlchemy (psycopg) ke Supabase Postgres dan helper transaksi.

Pemilik: Syahla. Lihat Kontrak bersama di dokumen rencana implementasi.
"""

from contextlib import contextmanager
from functools import lru_cache
from collections.abc import Iterator

import sqlalchemy
from sqlalchemy.engine import Engine, Connection

from app.config import konfigurasi


def buat_engine(url: str) -> Engine:
    """Membuat engine SQLAlchemy dari URL database."""

    if not url.strip():
        raise ValueError("DATABASE_URL belum dikonfigurasi")

    return sqlalchemy.create_engine(
        url,
        pool_pre_ping=True,
    )


@lru_cache(maxsize=1)
def ambil_engine() -> Engine:
    """Mengambil engine database yang digunakan aplikasi."""

    return buat_engine(konfigurasi.DATABASE_URL)


@contextmanager
def transaksi(engine: Engine | None = None) -> Iterator[Connection]:
    """Menjalankan transaksi dengan commit dan rollback otomatis."""

    if engine is None:
        engine = ambil_engine()

    with engine.begin() as conn:
        yield conn