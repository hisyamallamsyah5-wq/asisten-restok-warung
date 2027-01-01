"""Data dasbor pemilik warung (Tugas S3).

Pemilik: Syahla.
"""

from datetime import datetime, timedelta, timezone

from sqlalchemy import text

from app.database import transaksi
from app.db.produk import ambil_stok


WIB = timezone(timedelta(hours=7))


def ambil_dasbor(warung_id: str) -> dict:
    """Mengambil ringkasan kegiatan warung hari ini."""

    sekarang = datetime.now(WIB)

    awal_hari = sekarang.replace(
        hour=0,
        minute=0,
        second=0,
        microsecond=0,
    )

    akhir_hari = awal_hari + timedelta(days=1)

    with transaksi() as conn:

        # Menghitung omzet dan transaksi hari ini dalam WIB.
        penjualan = conn.execute(
            text("""
                SELECT
                    COALESCE(SUM(total), 0) AS omzet,
                    COUNT(*) AS jumlah_transaksi
                FROM transaksi
                WHERE warung_id = :warung_id
                    AND dibuat_pada >= :awal
                    AND dibuat_pada < :akhir
            """),
            {
                "warung_id": warung_id,
                "awal": awal_hari,
                "akhir": akhir_hari,
            },
        ).mappings().one()

        # Menghitung aksi yang masih menunggu persetujuan.
        aksi_menunggu = conn.execute(
            text("""
                SELECT COUNT(*)
                FROM aksi_tertunda
                WHERE warung_id = :warung_id
                    AND status = 'menunggu'
            """),
            {"warung_id": warung_id},
        ).scalar_one()

    # Menggunakan kembali fungsi pengambilan produk aktif.
    produk = ambil_stok(warung_id)

    stok_menipis = [
        barang.model_dump(mode="json")
        for barang in produk
        if barang.stok < barang.stok_minimum
    ]

    return {
        "omzet_hari_ini": int(penjualan["omzet"]),
        "jumlah_transaksi_hari_ini": int(
            penjualan["jumlah_transaksi"]
        ),
        "stok_menipis": stok_menipis,
        "aksi_menunggu": int(aksi_menunggu),
    }