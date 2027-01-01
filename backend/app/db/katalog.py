"""daftar_wilayah (Syahla, Tugas S5a)
daftar_katalog, buat_katalog, ubah_katalog (Isam, Tugas S6a dan S6c)

Pemilik: Syahla, Isam. Lihat docs/kontrak.md bagian 5, 7, dan 9.
"""

from sqlalchemy import text

from app.database import transaksi
from app.schemas import KatalogBarang, Wilayah


def daftar_katalog(termasuk_nonaktif: bool = False) -> list[KatalogBarang]:
    """Barang katalog bersama, urut nama. Yang nonaktif hanya untuk pengelola."""
    with transaksi() as conn:
        hasil = conn.execute(text("""
            SELECT CAST(id AS text) AS id, nama, kategori, satuan, aktif
            FROM katalog_barang
            WHERE aktif OR :termasuk_nonaktif
            ORDER BY nama
        """), {"termasuk_nonaktif": termasuk_nonaktif})
        return [KatalogBarang(**b) for b in hasil.mappings()]

def daftar_wilayah() -> list[Wilayah]:
    """Mengambil daftar wilayah untuk pilihan pendaftaran."""

    with transaksi() as conn:
        hasil = conn.execute(text("""
            SELECT CAST(id AS text) AS id, nama
            FROM wilayah
            ORDER BY nama
        """))

        return [
            Wilayah(**baris)
            for baris in hasil.mappings()
        ]
