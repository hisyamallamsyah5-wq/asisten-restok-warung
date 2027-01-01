"""buat_transaksi, ambil_struk, ringkas_penjualan

Pemilik: Syahla. Lihat Kontrak bersama di dokumen rencana implementasi.
"""

import secrets
import string

from datetime import datetime, timedelta, timezone
from typing import Literal
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.engine import Connection

from app.database import transaksi
from app.errors import (
    StokTidakCukup,
    UangKurang,
    ValidasiGagal,
)
from app.schemas import ItemKeranjang


WIB = timezone(timedelta(hours=7))
ANGKA_MAKS = 2_147_483_647
KARAKTER_STRUK = string.ascii_uppercase + string.digits


def _gabungkan_items(
    items: list[ItemKeranjang],
) -> dict[str, int]:
    """Validasi dan gabungkan produk yang sama."""

    if not items:
        raise ValidasiGagal("Keranjang tidak boleh kosong")

    gabungan: dict[str, int] = {}

    for item in items:
        if item.jumlah <= 0:
            raise ValidasiGagal(
                "Jumlah harus lebih dari 0"
            )

        try:
            produk_id = str(UUID(item.produk_id))
        except ValueError:
            raise ValidasiGagal(
                "Produk tidak ditemukan"
            )

        gabungan[produk_id] = (
            gabungan.get(produk_id, 0)
            + item.jumlah
        )

        if gabungan[produk_id] > ANGKA_MAKS:
            raise ValidasiGagal(
                "Jumlah barang terlalu besar"
            )

    return gabungan


def _buat_nomor_struk(
    conn: Connection,
    warung_id: str,
    waktu: datetime,
) -> str:
    """Membuat nomor struk per warung per hari WIB."""

    tanggal = waktu.astimezone(WIB).date()

    urutan = conn.execute(
        text("""
            INSERT INTO penomoran_struk (
                warung_id,
                tanggal,
                terakhir
            )
            VALUES (
                :warung_id,
                :tanggal,
                1
            )
            ON CONFLICT (warung_id, tanggal)
            DO UPDATE SET
                terakhir = penomoran_struk.terakhir + 1
            RETURNING terakhir
        """),
        {
            "warung_id": warung_id,
            "tanggal": tanggal,
        },
    ).scalar_one()

    if urutan > 9999:
        raise ValidasiGagal(
            "Batas nomor struk harian tercapai"
        )

    kode_acak = "".join(
        secrets.choice(KARAKTER_STRUK)
        for _ in range(6)
    )

    return (
        f"TRX-{tanggal:%Y%m%d}-"
        f"{urutan:04d}-{kode_acak}"
    )


def buat_transaksi(
    warung_id: str,
    items: list[ItemKeranjang],
    metode: Literal["tunai", "non_tunai"],
    uang_diterima: int,
) -> dict:
    """Menyimpan penjualan dan mengurangi stok secara atomik."""

    if metode not in ("tunai", "non_tunai"):
        raise ValidasiGagal(
            "Metode pembayaran tidak valid"
        )

    if not 0 <= uang_diterima <= ANGKA_MAKS:
        raise ValidasiGagal(
            "Jumlah pembayaran tidak valid"
        )

    gabungan = _gabungkan_items(items)

    total = 0
    detail_items = []

    with transaksi() as conn:

        # Urutan ID konsisten untuk mengurangi risiko deadlock.
        for produk_id, jumlah in sorted(gabungan.items()):

            produk = conn.execute(
                text("""
                    UPDATE produk p
                    SET stok = p.stok - :jumlah
                    FROM katalog_barang k
                    WHERE k.id = p.katalog_id
                      AND p.id = :produk_id
                      AND p.warung_id = :warung_id
                      AND p.aktif
                      AND p.stok >= :jumlah
                    RETURNING
                        k.nama,
                        p.harga_jual,
                        p.harga_beli_terakhir
                """),
                {
                    "produk_id": produk_id,
                    "warung_id": warung_id,
                    "jumlah": jumlah,
                },
            ).mappings().first()

            if produk is None:
                nama = conn.execute(
                    text("""
                        SELECT k.nama
                        FROM produk p
                        JOIN katalog_barang k
                          ON k.id = p.katalog_id
                        WHERE p.id = :produk_id
                          AND p.warung_id = :warung_id
                          AND p.aktif
                    """),
                    {
                        "produk_id": produk_id,
                        "warung_id": warung_id,
                    },
                ).scalar_one_or_none()

                if nama is None:
                    raise ValidasiGagal(
                        "Produk tidak ditemukan"
                    )

                raise StokTidakCukup(nama)

            subtotal = produk["harga_jual"] * jumlah
            total += subtotal

            if total > ANGKA_MAKS:
                raise ValidasiGagal(
                    "Total transaksi terlalu besar"
                )

            detail_items.append(
                {
                    "produk_id": produk_id,
                    "nama_saat_itu": produk["nama"],
                    "jumlah": jumlah,
                    "harga_jual_saat_itu": (
                        produk["harga_jual"]
                    ),
                    "harga_beli_saat_itu": (
                        produk["harga_beli_terakhir"]
                    ),
                }
            )

        # Validasi pembayaran.
        if metode == "tunai":
            if uang_diterima < total:
                raise UangKurang()

            kembalian = uang_diterima - total

        else:
            uang_diterima = total
            kembalian = 0

        waktu = datetime.now(timezone.utc)

        nomor_struk = _buat_nomor_struk(
            conn,
            warung_id,
            waktu,
        )

        transaksi_id = conn.execute(
            text("""
                INSERT INTO transaksi (
                    warung_id,
                    nomor_struk,
                    metode,
                    total,
                    uang_diterima,
                    kembalian,
                    dibuat_pada
                )
                VALUES (
                    :warung_id,
                    :nomor_struk,
                    :metode,
                    :total,
                    :uang_diterima,
                    :kembalian,
                    :dibuat_pada
                )
                RETURNING id
            """),
            {
                "warung_id": warung_id,
                "nomor_struk": nomor_struk,
                "metode": metode,
                "total": total,
                "uang_diterima": uang_diterima,
                "kembalian": kembalian,
                "dibuat_pada": waktu,
            },
        ).scalar_one()

        for item in detail_items:
            conn.execute(
                text("""
                    INSERT INTO item_transaksi (
                        transaksi_id,
                        produk_id,
                        nama_saat_itu,
                        jumlah,
                        harga_jual_saat_itu,
                        harga_beli_saat_itu
                    )
                    VALUES (
                        :transaksi_id,
                        :produk_id,
                        :nama_saat_itu,
                        :jumlah,
                        :harga_jual_saat_itu,
                        :harga_beli_saat_itu
                    )
                """),
                {
                    "transaksi_id": transaksi_id,
                    **item,
                },
            )

    return {
        "nomor_struk": nomor_struk,
        "total": total,
        "kembalian": kembalian,
    }


def ambil_struk(nomor: str) -> dict | None:
    """Mengambil struk publik tanpa membocorkan harga beli."""

    with transaksi() as conn:
        data = conn.execute(
            text("""
                SELECT
                    t.id,
                    w.nama AS nama_warung,
                    t.nomor_struk,
                    t.dibuat_pada,
                    t.metode,
                    t.total,
                    t.uang_diterima,
                    t.kembalian
                FROM transaksi t
                JOIN warung w
                  ON w.id = t.warung_id
                WHERE t.nomor_struk = :nomor
            """),
            {"nomor": nomor},
        ).mappings().first()

        if data is None:
            return None

        items = conn.execute(
            text("""
                SELECT
                    nama_saat_itu AS nama,
                    jumlah,
                    harga_jual_saat_itu AS harga_jual,
                    jumlah * harga_jual_saat_itu
                        AS subtotal
                FROM item_transaksi
                WHERE transaksi_id = :transaksi_id
                ORDER BY nama_saat_itu, produk_id
            """),
            {"transaksi_id": data["id"]},
        ).mappings().all()

        dibuat_pada = (
            data["dibuat_pada"]
            .astimezone(timezone.utc)
            .isoformat()
            .replace("+00:00", "Z")
        )

        return {
            "nama_warung": data["nama_warung"],
            "nomor_struk": data["nomor_struk"],
            "dibuat_pada": dibuat_pada,
            "metode": data["metode"],
            "total": data["total"],
            "uang_diterima": data["uang_diterima"],
            "kembalian": data["kembalian"],
            "items": [dict(item) for item in items],
        }

def ringkas_penjualan(
    warung_id: str,
    mulai: str,
    selesai: str,
) -> list[dict]:
    """Menghitung ringkasan penjualan per produk."""

    from datetime import date

    try:
        tanggal_mulai = date.fromisoformat(mulai)
        tanggal_selesai = date.fromisoformat(selesai)

        if tanggal_mulai > tanggal_selesai:
            raise ValidasiGagal(
                "Periode penjualan tidak valid"
            )

        waktu_mulai = datetime.combine(
            tanggal_mulai,
            datetime.min.time(),
            tzinfo=WIB,
        )

        waktu_selesai = datetime.combine(
            tanggal_selesai + timedelta(days=1),
            datetime.min.time(),
            tzinfo=WIB,
        )

    except (ValueError, OverflowError):
        raise ValidasiGagal(
            "Tanggal penjualan tidak valid"
        ) from None

    with transaksi() as conn:
        hasil = conn.execute(
            text("""
                SELECT
                    CAST(p.id AS text) AS produk_id,
                    k.nama,

                    SUM(i.jumlah) AS terjual,

                    SUM(
                        CAST(i.jumlah AS bigint)
                        * i.harga_jual_saat_itu
                    ) AS omzet,

                    SUM(
                        CAST(i.jumlah AS bigint)
                        * i.harga_beli_saat_itu
                    ) AS modal

                FROM item_transaksi i

                JOIN transaksi t
                  ON t.id = i.transaksi_id

                JOIN produk p
                  ON p.id = i.produk_id
                  AND p.warung_id = t.warung_id

                JOIN katalog_barang k
                  ON k.id = p.katalog_id

                WHERE t.warung_id = :warung_id
                  AND t.dibuat_pada >= :mulai
                  AND t.dibuat_pada < :selesai

                GROUP BY p.id, k.nama
                ORDER BY k.nama, p.id
            """),
            {
                "warung_id": warung_id,
                "mulai": waktu_mulai,
                "selesai": waktu_selesai,
            },
        ).mappings().all()

    return [
        {
            "produk_id": baris["produk_id"],
            "nama": baris["nama"],
            "terjual": int(baris["terjual"]),
            "omzet": int(baris["omzet"]),
            "laba_kotor": (
                int(baris["omzet"])
                - int(baris["modal"])
            ),
        }
        for baris in hasil
    ]