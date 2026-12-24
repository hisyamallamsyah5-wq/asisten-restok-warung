"""Tes engine dan helper transaksi database.

Pemilik: Syahla.
"""

from unittest.mock import MagicMock, patch

import pytest

from app import database


def test_buat_engine():
    url = "postgresql+psycopg://user:dummy@localhost/db_uji"

    with patch("sqlalchemy.create_engine") as mock_create:
        hasil = database.buat_engine(url)

        mock_create.assert_called_once_with(
            url,
            pool_pre_ping=True,
        )

        assert hasil is mock_create.return_value


def test_database_url_kosong():
    with pytest.raises(ValueError):
        database.buat_engine("")


def test_transaksi_berhasil():
    engine = MagicMock()
    koneksi = engine.begin.return_value.__enter__.return_value

    with database.transaksi(engine) as conn:
        assert conn is koneksi

    engine.begin.assert_called_once()

    engine.begin.return_value.__exit__.assert_called_once_with(
        None, None, None
    )


def test_transaksi_gagal():
    engine = MagicMock()

    with pytest.raises(RuntimeError):
        with database.transaksi(engine):
            raise RuntimeError("Simulasi transaksi gagal")

    argumen = engine.begin.return_value.__exit__.call_args.args

    assert argumen[0] is RuntimeError

def test_ambil_engine():
    database.ambil_engine.cache_clear()

    try:
        with patch("app.database.buat_engine") as mock_buat:
            hasil = database.ambil_engine()

            mock_buat.assert_called_once_with(
                database.konfigurasi.DATABASE_URL
            )

            assert hasil is mock_buat.return_value
    finally:
        database.ambil_engine.cache_clear()


def test_ambil_engine_cache():
    database.ambil_engine.cache_clear()

    try:
        with patch("app.database.buat_engine") as mock_buat:
            engine_pertama = database.ambil_engine()
            engine_kedua = database.ambil_engine()

            assert engine_pertama is engine_kedua
            mock_buat.assert_called_once()
    finally:
        database.ambil_engine.cache_clear()