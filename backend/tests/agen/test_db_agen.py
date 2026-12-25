"""Tes untuk app/db/agen.py.

Memakai fixture database_tes (tests/conftest.py), jadi hanya jalan di DATABASE_URL_TEST.

Pemilik: Naira.
"""

from uuid import uuid4

import pytest
from sqlalchemy import text

from app.database import transaksi
from app.db.agen import simpan_aksi
from app.errors import TidakDitemukan
from scripts.data_seed import buat_data_seed

WARUNG_DEMO = buat_data_seed(42)["warung"]["id"]


@pytest.fixture
def run_id(database_tes):
    run = str(uuid4())
    with transaksi() as conn:
        conn.execute(text("""
            INSERT INTO run_agen (id, warung_id, perintah) VALUES (:id, :warung_id, 'tes')
        """), {"id": run, "warung_id": WARUNG_DEMO})
    yield run
    with transaksi() as conn:
        conn.execute(text("DELETE FROM aksi_tertunda WHERE run_id = :id"), {"id": run})
        conn.execute(text("DELETE FROM run_agen WHERE id = :id"), {"id": run})


def jumlah_aksi(run: str) -> int:
    with transaksi() as conn:
        return conn.execute(text("SELECT count(*) FROM aksi_tertunda WHERE run_id = :id"),
                            {"id": run}).scalar_one()


def test_simpan_aksi(run_id):
    aksi = simpan_aksi(WARUNG_DEMO, run_id, "ubah_harga_jual", {"harga_baru": 18000})
    assert (aksi.run_id, aksi.status, aksi.argumen) == (run_id, "menunggu", {"harga_baru": 18000})
    assert jumlah_aksi(run_id) == 1


def test_simpan_aksi_ke_run_warung_lain_ditolak(run_id):
    with pytest.raises(TidakDitemukan):
        simpan_aksi(str(uuid4()), run_id, "ubah_harga_jual", {})
    assert jumlah_aksi(run_id) == 0
