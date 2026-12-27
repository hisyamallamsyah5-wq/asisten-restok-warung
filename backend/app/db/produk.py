
"""ambil_stok, ubah_harga_jual, terima_barang (Syahla)
buat_produk, ubah_produk, nonaktifkan_produk (Isam, Tugas S6a)

Pemilik: Syahla. Lihat Kontrak bersama di dokumen rencana implementasi.
"""

from uuid import UUID

from sqlalchemy import text

from app.database import transaksi
from app.errors import SudahAda, TidakDitemukan, ValidasiGagal
from app.schemas import Produk, ProdukBaru, ProdukUbah

ANGKA_MAKS = 2_147_483_647   # batas kolom integer Postgres


def _uuid_sah(nilai: str) -> bool:
    # Postgres melempar error (jadi 500) kalau kolom uuid dibandingkan dengan teks sembarang.
    try:
        UUID(nilai)
    except ValueError:
        return False
    return True


def _cek_angka(*angka: int) -> None:
    if any(a < 0 for a in angka):
        raise ValidasiGagal("harga dan stok tidak boleh negatif")
    if any(a > ANGKA_MAKS for a in angka):
        raise ValidasiGagal("harga atau stok terlalu besar")


def buat_produk(warung_id: str, data: ProdukBaru) -> Produk:
    """Tambah barang dari katalog. Barang yang pernah dihapus diaktifkan lagi dengan isi baru."""
    _cek_angka(data.harga_jual, data.harga_beli_terakhir, data.stok, data.stok_minimum)
    with transaksi() as conn:
        katalog = None
        if _uuid_sah(data.katalog_id):
            katalog = conn.execute(text("""
                SELECT nama, kategori, satuan FROM katalog_barang WHERE id = :id AND aktif
            """), {"id": data.katalog_id}).mappings().first()
        if katalog is None:
            raise ValidasiGagal("barang tidak ada di katalog")

        # Satu perintah untuk tiga keadaan, jadi aman walaupun tombol Simpan ditekan dua kali:
        # belum ada -> INSERT, pernah dihapus -> UPDATE, masih aktif -> tidak ada baris kembali.
        produk = conn.execute(text("""
            INSERT INTO produk (warung_id, katalog_id, harga_jual, harga_beli_terakhir,
                                stok, stok_minimum)
            VALUES (:warung_id, :katalog_id, :harga_jual, :harga_beli_terakhir,
                    :stok, :stok_minimum)
            ON CONFLICT (warung_id, katalog_id) DO UPDATE SET
                harga_jual = excluded.harga_jual,
                harga_beli_terakhir = excluded.harga_beli_terakhir,
                stok = excluded.stok, stok_minimum = excluded.stok_minimum, aktif = true
            WHERE NOT produk.aktif
            RETURNING CAST(id AS text) AS id, CAST(katalog_id AS text) AS katalog_id,
                      harga_jual, harga_beli_terakhir, stok, stok_minimum
        """), {"warung_id": warung_id, **data.model_dump()}).mappings().first()
        if produk is None:
            raise SudahAda("Barang sudah ada di warung")
        return Produk(**katalog, **produk)


def ubah_produk(warung_id: str, produk_id: str, data: ProdukUbah) -> Produk:
    """Ubah harga dan stok minimum. Stok tidak bisa diubah dari sini."""
    _cek_angka(data.harga_jual, data.harga_beli_terakhir, data.stok_minimum)
    produk = None
    if _uuid_sah(produk_id):
        with transaksi() as conn:
            produk = conn.execute(text("""
                UPDATE produk p SET harga_jual = :harga_jual,
                    harga_beli_terakhir = :harga_beli_terakhir, stok_minimum = :stok_minimum
                FROM katalog_barang k
                WHERE k.id = p.katalog_id
                  AND p.id = :id AND p.warung_id = :warung_id AND p.aktif
                RETURNING CAST(p.id AS text) AS id, CAST(p.katalog_id AS text) AS katalog_id,
                          k.nama, k.kategori, k.satuan, p.harga_jual, p.harga_beli_terakhir,
                          p.stok, p.stok_minimum
            """), {"id": produk_id, "warung_id": warung_id, **data.model_dump()}
            ).mappings().first()
    if produk is None:
        raise TidakDitemukan("Barang tidak ditemukan")
    return Produk(**produk)


def nonaktifkan_produk(warung_id: str, produk_id: str) -> None:
    """Sembunyikan barang. Barisnya tetap ada karena masih dirujuk transaksi lama."""
    berubah = 0
    if _uuid_sah(produk_id):
        with transaksi() as conn:
            berubah = conn.execute(text("""
                UPDATE produk SET aktif = false
                WHERE id = :id AND warung_id = :warung_id AND aktif
            """), {"id": produk_id, "warung_id": warung_id}).rowcount
    if berubah == 0:
        raise TidakDitemukan("Barang tidak ditemukan")


def ambil_stok(
    warung_id: str,
    produk_ids: list[str] | None = None,
) -> list[Produk]:
    """Mengambil produk aktif milik warung."""

    ids = []

    if produk_ids is not None:
        ids = [
            str(UUID(produk_id))
            for produk_id in produk_ids
            if _uuid_sah(produk_id)
        ]

        if not ids:
            return []

    with transaksi() as conn:
        hasil = conn.execute(
            text("""
                SELECT
                    CAST(p.id AS text) AS id,
                    CAST(p.katalog_id AS text) AS katalog_id,
                    k.nama,
                    k.kategori,
                    k.satuan,
                    p.harga_jual,
                    p.harga_beli_terakhir,
                    p.stok,
                    p.stok_minimum
                FROM produk p
                JOIN katalog_barang k
                  ON k.id = p.katalog_id
                WHERE p.warung_id = :warung_id
                  AND p.aktif
                  AND (
                      :semua_produk
                      OR p.id = ANY(CAST(:produk_ids AS uuid[]))
                  )
                ORDER BY k.nama, p.id
            """),
            {
                "warung_id": warung_id,
                "semua_produk": produk_ids is None,
                "produk_ids": ids,
            },
        ).mappings().all()

    return [
        Produk(**baris)
        for baris in hasil
    ]

def terima_barang(
    warung_id: str,
    produk_id: str,
    jumlah: int,
) -> Produk:
    """Menambah stok barang milik warung secara atomik."""

    if jumlah <= 0:
        raise ValidasiGagal(
            "Jumlah harus lebih dari 0"
        )

    if jumlah > ANGKA_MAKS:
        raise ValidasiGagal(
            "Jumlah barang terlalu besar"
        )

    if not _uuid_sah(produk_id):
        raise TidakDitemukan(
            "Barang tidak ditemukan"
        )

    with transaksi() as conn:
        produk = conn.execute(
            text("""
                UPDATE produk p
                SET stok = p.stok + :jumlah

                FROM katalog_barang k

                WHERE k.id = p.katalog_id
                  AND p.id = :produk_id
                  AND p.warung_id = :warung_id
                  AND p.aktif
                  AND p.stok <= :batas_stok

                RETURNING
                    CAST(p.id AS text) AS id,
                    CAST(p.katalog_id AS text) AS katalog_id,
                    k.nama,
                    k.kategori,
                    k.satuan,
                    p.harga_jual,
                    p.harga_beli_terakhir,
                    p.stok,
                    p.stok_minimum
            """),
            {
                "produk_id": produk_id,
                "warung_id": warung_id,
                "jumlah": jumlah,
                "batas_stok": ANGKA_MAKS - jumlah,
            },
        ).mappings().first()

        if produk is None:
            ada = conn.execute(
                text("""
                    SELECT id
                    FROM produk
                    WHERE id = :produk_id
                      AND warung_id = :warung_id
                      AND aktif
                """),
                {
                    "produk_id": produk_id,
                    "warung_id": warung_id,
                },
            ).scalar_one_or_none()

            if ada is None:
                raise TidakDitemukan(
                    "Barang tidak ditemukan"
                )

            raise ValidasiGagal(
                "Stok terlalu besar"
            )

        return Produk(**produk)

def ubah_harga_jual(
    warung_id: str,
    produk_id: str,
    harga_baru: int,
) -> Produk:
    """Mengubah harga jual barang milik warung."""

    _cek_angka(harga_baru)

    if not _uuid_sah(produk_id):
        raise TidakDitemukan(
            "Barang tidak ditemukan"
        )

    with transaksi() as conn:
        produk = conn.execute(
            text("""
                UPDATE produk p
                SET harga_jual = :harga_baru

                FROM katalog_barang k

                WHERE k.id = p.katalog_id
                  AND p.id = :produk_id
                  AND p.warung_id = :warung_id
                  AND p.aktif

                RETURNING
                    CAST(p.id AS text) AS id,
                    CAST(p.katalog_id AS text) AS katalog_id,
                    k.nama,
                    k.kategori,
                    k.satuan,
                    p.harga_jual,
                    p.harga_beli_terakhir,
                    p.stok,
                    p.stok_minimum
            """),
            {
                "produk_id": produk_id,
                "warung_id": warung_id,
                "harga_baru": harga_baru,
            },
        ).mappings().first()

        if produk is None:
            raise TidakDitemukan(
                "Barang tidak ditemukan"
            )

        return Produk(**produk)