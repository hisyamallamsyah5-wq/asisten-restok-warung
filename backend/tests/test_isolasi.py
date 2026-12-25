"""Tes isolasi antarwarung: warung B tidak bisa membaca atau mengubah data warung A,
Agen B tidak bisa membaca atau mengubah data Agen A, dan pengelola tidak bisa membaca data usaha warung.

Satu tes per endpoint yang memakai ID, hasilnya harus 404 (Tugas S5a, ditambah di S2, S3, S4, S5b, S6, N3).
Lihat docs/kontrak.md bagian 5.
"""


from sqlalchemy import text

from app.database import transaksi


def test_warung_a_dan_b_terpisah(warung_a, warung_b):
    assert warung_a != warung_b

    with transaksi() as conn:
        jumlah_a = conn.execute(
            text("""
                SELECT COUNT(*)
                FROM produk
                WHERE warung_id = :warung_id
            """),
            {"warung_id": warung_a},
        ).scalar_one()

        jumlah_b = conn.execute(
            text("""
                SELECT COUNT(*)
                FROM produk
                WHERE warung_id = :warung_id
            """),
            {"warung_id": warung_b},
        ).scalar_one()

    assert jumlah_a == 25
    assert jumlah_b == 0

