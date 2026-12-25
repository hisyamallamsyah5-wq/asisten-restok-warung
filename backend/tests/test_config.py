
"""Pengujian konfigurasi backend."""

from app import config


def test_database_url(monkeypatch):
    url = "postgresql+psycopg://user:dummy@localhost/db_uji"
    monkeypatch.setenv("DATABASE_URL", url)

    assert config.baca_konfigurasi().DATABASE_URL == url


def test_session_secret(monkeypatch):
    monkeypatch.setenv("SESSION_SECRET", "secret-khusus-pengujian")

    assert (
        config.baca_konfigurasi().SESSION_SECRET
        == "secret-khusus-pengujian"
    )


def test_batas_run_harian_default(monkeypatch):
    monkeypatch.delenv("BATAS_RUN_HARIAN", raising=False)

    assert config.baca_konfigurasi().BATAS_RUN_HARIAN == 20


def test_batas_run_harian_integer(monkeypatch):
    monkeypatch.setenv("BATAS_RUN_HARIAN", "30")

    hasil = config.baca_konfigurasi().BATAS_RUN_HARIAN

    assert hasil == 30
    assert isinstance(hasil, int)


def test_email_penyalur_tiruan(monkeypatch):
    monkeypatch.setenv(
        "EMAIL_PENYALUR_TIRUAN",
        "pengujian@example.com",
    )

    assert (
        config.baca_konfigurasi().EMAIL_PENYALUR_TIRUAN
        == "pengujian@example.com"
    )
