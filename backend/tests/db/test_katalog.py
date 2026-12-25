"""Tes untuk app/db/katalog.py.

Pemilik: Syahla, Isam.
"""

from uuid import uuid4

import pytest
from sqlalchemy import text

from app.database import transaksi
from app.db.katalog import daftar_katalog
from scripts.data_seed import buat_data_seed

# Tanpa conftest.py (database_tes), tes berhenti sebelum menyentuh database mana pun.
pytestmark = pytest.mark.usefixtures("database_tes")

# --- daftar_katalog (Isam, S6a) ---


@pytest.fixture
def barang_nonaktif():
    """Satu barang katalog nonaktif, dihapus lagi setelah tes."""
    id_barang = str(uuid4())
    with transaksi() as conn:
        conn.execute(text("""
            INSERT INTO katalog_barang (id, nama, kategori, satuan, aktif)
            VALUES (:id, :nama, 'Tes', 'pcs', false)
        """), {"id": id_barang, "nama": f"Barang Tes {id_barang}"})
    yield id_barang
    with transaksi() as conn:
        conn.execute(text("DELETE FROM katalog_barang WHERE id = :id"), {"id": id_barang})


def test_katalog_berisi_barang_seed():
    hasil = {k.id: k for k in daftar_katalog()}
    for k in buat_data_seed(42)["katalog_barang"]:
        assert hasil[k["id"]].model_dump() == k


def test_katalog_menyembunyikan_barang_nonaktif(barang_nonaktif):
    assert barang_nonaktif not in {k.id for k in daftar_katalog()}


def test_katalog_lengkap_untuk_pengelola(barang_nonaktif):
    barang = next(k for k in daftar_katalog(termasuk_nonaktif=True) if k.id == barang_nonaktif)
    assert barang.aktif is False
