"""Tes untuk app/db/transaksi.py.

Pemilik: Syahla. Lihat Kontrak bersama di dokumen rencana implementasi.
"""

import re
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from threading import Barrier
from uuid import uuid4

import pytest
from sqlalchemy import text

from app.database import transaksi
from app.db.transaksi import buat_transaksi, ambil_struk
from app.errors import (
    StokTidakCukup,
    UangKurang,
    ValidasiGagal,
)
from app.schemas import ItemKeranjang


WIB = timezone(timedelta(hours=7))


@pytest.fixture
def produk_tes(warung_b):
    """Membuat produk sementara dengan stok 10."""

    with transaksi() as conn:
        katalog_id = conn.execute(
            text("""
                SELECT id
                FROM katalog_barang
                WHERE aktif
                ORDER BY id
                LIMIT 1
            """)
        ).scalar_one()

        produk_id = conn.execute(
            text("""
                INSERT INTO produk (
                    warung_id,
                    katalog_id,
                    harga_jual,
                    harga_beli_terakhir,
                    stok,
                    stok_minimum
                )
                VALUES (
                    :warung_id,
                    :katalog_id,
                    5000,
                    3000,
                    10,
                    2
                )
                RETURNING id
            """),
            {
                "warung_id": warung_b,
                "katalog_id": katalog_id,
            },
        ).scalar_one()

    return str(produk_id)


def baca_stok(warung_id: str, produk_id: str) -> int:
    with transaksi() as conn:
        return conn.execute(
            text("""
                SELECT stok
                FROM produk
                WHERE id = :produk_id
                  AND warung_id = :warung_id
            """),
            {
                "produk_id": produk_id,
                "warung_id": warung_id,
            },
        ).scalar_one()


def test_transaksi_berhasil(warung_b, produk_tes):
    hasil = buat_transaksi(
        warung_b,
        [
            ItemKeranjang(
                produk_id=produk_tes,
                jumlah=2,
            )
        ],
        "tunai",
        15000,
    )

    assert hasil["total"] == 10000
    assert hasil["kembalian"] == 5000
    assert baca_stok(warung_b, produk_tes) == 8

    assert re.fullmatch(
        r"TRX-\d{8}-\d{4}-[A-Z0-9]{6}",
        hasil["nomor_struk"],
    )


def test_uang_kurang(warung_b, produk_tes):
    with pytest.raises(UangKurang):
        buat_transaksi(
            warung_b,
            [
                ItemKeranjang(
                    produk_id=produk_tes,
                    jumlah=2,
                )
            ],
            "tunai",
            5000,
        )

    assert baca_stok(warung_b, produk_tes) == 10


def test_stok_tidak_cukup(warung_b, produk_tes):
    with pytest.raises(StokTidakCukup):
        buat_transaksi(
            warung_b,
            [
                ItemKeranjang(
                    produk_id=produk_tes,
                    jumlah=11,
                )
            ],
            "tunai",
            100000,
        )

    assert baca_stok(warung_b, produk_tes) == 10


@pytest.mark.parametrize("jumlah", [0, -1])
def test_jumlah_tidak_valid(
    warung_b,
    produk_tes,
    jumlah,
):
    with pytest.raises(ValidasiGagal):
        buat_transaksi(
            warung_b,
            [
                ItemKeranjang(
                    produk_id=produk_tes,
                    jumlah=jumlah,
                )
            ],
            "tunai",
            10000,
        )

    assert baca_stok(warung_b, produk_tes) == 10


def test_produk_tidak_ditemukan(warung_b):
    with pytest.raises(ValidasiGagal):
        buat_transaksi(
            warung_b,
            [
                ItemKeranjang(
                    produk_id=str(uuid4()),
                    jumlah=1,
                )
            ],
            "tunai",
            10000,
        )


def test_keranjang_kosong(warung_b):
    with pytest.raises(ValidasiGagal):
        buat_transaksi(
            warung_b,
            [],
            "tunai",
            10000,
        )


def test_produk_duplikat_digabung(
    warung_b,
    produk_tes,
):
    hasil = buat_transaksi(
        warung_b,
        [
            ItemKeranjang(
                produk_id=produk_tes,
                jumlah=2,
            ),
            ItemKeranjang(
                produk_id=produk_tes,
                jumlah=3,
            ),
        ],
        "tunai",
        30000,
    )

    assert hasil["total"] == 25000
    assert hasil["kembalian"] == 5000
    assert baca_stok(warung_b, produk_tes) == 5

    struk = ambil_struk(hasil["nomor_struk"])

    assert struk is not None
    assert len(struk["items"]) == 1
    assert struk["items"][0]["jumlah"] == 5


def test_nomor_struk_berurutan(
    warung_b,
    produk_tes,
):
    items = [
        ItemKeranjang(
            produk_id=produk_tes,
            jumlah=1,
        )
    ]

    tanggal = datetime.now(WIB).strftime("%Y%m%d")

    pertama = buat_transaksi(
        warung_b, items, "tunai", 5000
    )

    kedua = buat_transaksi(
        warung_b, items, "tunai", 5000
    )

    assert pertama["nomor_struk"].startswith(
        f"TRX-{tanggal}-0001-"
    )

    assert kedua["nomor_struk"].startswith(
        f"TRX-{tanggal}-0002-"
    )

    assert pertama["nomor_struk"] != kedua["nomor_struk"]


def test_dua_transaksi_berebut_stok(
    warung_b,
    produk_tes,
):
    with transaksi() as conn:
        conn.execute(
            text("""
                UPDATE produk
                SET stok = 1
                WHERE id = :id
                  AND warung_id = :warung_id
            """),
            {
                "id": produk_tes,
                "warung_id": warung_b,
            },
        )

    gerbang = Barrier(2)

    def jual():
        gerbang.wait(timeout=10)

        try:
            buat_transaksi(
                warung_b,
                [
                    ItemKeranjang(
                        produk_id=produk_tes,
                        jumlah=1,
                    )
                ],
                "tunai",
                5000,
            )
            return "berhasil"

        except StokTidakCukup:
            return "stok_habis"

    with ThreadPoolExecutor(max_workers=2) as pool:
        pertama = pool.submit(jual)
        kedua = pool.submit(jual)

        hasil = [
            pertama.result(timeout=30),
            kedua.result(timeout=30),
        ]

    assert hasil.count("berhasil") == 1
    assert hasil.count("stok_habis") == 1
    assert baca_stok(warung_b, produk_tes) == 0

    with transaksi() as conn:
        jumlah = conn.execute(
            text("""
                SELECT COUNT(*)
                FROM transaksi
                WHERE warung_id = :warung_id
            """),
            {"warung_id": warung_b},
        ).scalar_one()

    assert jumlah == 1


def test_isolasi_transaksi(warung_a, warung_b):
    with transaksi() as conn:
        produk_id = conn.execute(
            text("""
                SELECT id
                FROM produk
                WHERE warung_id = :warung_id
                  AND aktif
                  AND stok > 0
                LIMIT 1
            """),
            {"warung_id": warung_a},
        ).scalar_one()

    produk_id = str(produk_id)
    stok_awal = baca_stok(warung_a, produk_id)

    with pytest.raises(ValidasiGagal):
        buat_transaksi(
            warung_b,
            [
                ItemKeranjang(
                    produk_id=produk_id,
                    jumlah=1,
                )
            ],
            "tunai",
            100000,
        )

    assert baca_stok(
        warung_a, produk_id
    ) == stok_awal


def test_ambil_struk(warung_b, produk_tes):
    hasil = buat_transaksi(
        warung_b,
        [
            ItemKeranjang(
                produk_id=produk_tes,
                jumlah=2,
            )
        ],
        "tunai",
        15000,
    )

    struk = ambil_struk(hasil["nomor_struk"])

    assert struk is not None
    assert struk["nama_warung"]
    assert struk["nomor_struk"] == hasil["nomor_struk"]
    assert struk["total"] == 10000
    assert struk["uang_diterima"] == 15000
    assert struk["kembalian"] == 5000
    assert struk["metode"] == "tunai"

    assert len(struk["items"]) == 1

    item = struk["items"][0]

    assert item["jumlah"] == 2
    assert item["harga_jual"] == 5000
    assert item["subtotal"] == 10000
    assert "harga_beli" not in item
    assert "harga_beli_saat_itu" not in item


def test_struk_tidak_ditemukan():
    assert ambil_struk(
        "TRX-20000101-0001-ABC123"
    ) is None


def test_harga_historis(warung_b, produk_tes):
    hasil = buat_transaksi(
        warung_b,
        [
            ItemKeranjang(
                produk_id=produk_tes,
                jumlah=2,
            )
        ],
        "tunai",
        10000,
    )

    with transaksi() as conn:
        conn.execute(
            text("""
                UPDATE produk
                SET harga_jual = 7000,
                    harga_beli_terakhir = 4000
                WHERE id = :id
                  AND warung_id = :warung_id
            """),
            {
                "id": produk_tes,
                "warung_id": warung_b,
            },
        )

        item = conn.execute(
            text("""
                SELECT
                    i.harga_jual_saat_itu,
                    i.harga_beli_saat_itu
                FROM item_transaksi i
                JOIN transaksi t
                  ON t.id = i.transaksi_id
                WHERE t.nomor_struk = :nomor
                  AND t.warung_id = :warung_id
            """),
            {
                "nomor": hasil["nomor_struk"],
                "warung_id": warung_b,
            },
        ).mappings().one()

    assert item["harga_jual_saat_itu"] == 5000
    assert item["harga_beli_saat_itu"] == 3000

    struk = ambil_struk(hasil["nomor_struk"])

    assert struk["items"][0]["harga_jual"] == 5000
    assert struk["total"] == 10000

def test_transaksi_non_tunai(warung_b, produk_tes):
    hasil = buat_transaksi(
        warung_b,
        [
            ItemKeranjang(
                produk_id=produk_tes,
                jumlah=2,
            )
        ],
        "non_tunai",
        0,
    )

    assert hasil["total"] == 10000
    assert hasil["kembalian"] == 0
    assert baca_stok(warung_b, produk_tes) == 8

    struk = ambil_struk(hasil["nomor_struk"])

    assert struk is not None
    assert struk["metode"] == "non_tunai"
    assert struk["uang_diterima"] == 10000
    assert struk["kembalian"] == 0

def test_rollback_beberapa_produk(warung_b, produk_tes):
    with transaksi() as conn:
        produk_kedua = conn.execute(
            text("""
                INSERT INTO produk (
                    warung_id,
                    katalog_id,
                    harga_jual,
                    harga_beli_terakhir,
                    stok,
                    stok_minimum
                )
                SELECT
                    :warung_id,
                    k.id,
                    5000,
                    3000,
                    10,
                    2
                FROM katalog_barang k
                WHERE k.aktif
                  AND NOT EXISTS (
                      SELECT 1
                      FROM produk p
                      WHERE p.katalog_id = k.id
                        AND p.warung_id = :warung_id
                  )
                ORDER BY k.id
                LIMIT 1
                RETURNING id
            """),
            {"warung_id": warung_b},
        ).scalar_one()

        jumlah_sebelum = conn.execute(
            text("""
                SELECT COUNT(*)
                FROM transaksi
                WHERE warung_id = :warung_id
            """),
            {"warung_id": warung_b},
        ).scalar_one()

    pertama, kedua = sorted(
        [produk_tes, str(produk_kedua)]
    )

    with pytest.raises(StokTidakCukup):
        buat_transaksi(
            warung_b,
            [
                ItemKeranjang(
                    produk_id=pertama,
                    jumlah=2,
                ),
                ItemKeranjang(
                    produk_id=kedua,
                    jumlah=11,
                ),
            ],
            "tunai",
            100000,
        )

    assert baca_stok(warung_b, pertama) == 10
    assert baca_stok(warung_b, kedua) == 10

    with transaksi() as conn:
        jumlah_sesudah = conn.execute(
            text("""
                SELECT COUNT(*)
                FROM transaksi
                WHERE warung_id = :warung_id
            """),
            {"warung_id": warung_b},
        ).scalar_one()

    assert jumlah_sesudah == jumlah_sebelum

def test_ringkas_penjualan_demo(warung_a):
    from app.db.transaksi import ringkas_penjualan

    hasil = ringkas_penjualan(
        warung_a,
        "2000-01-01",
        "2100-01-01",
    )

    telur = next(
        barang for barang in hasil
        if barang["nama"] == "Telur Ayam"
    )

    assert telur["terjual"] > 0
    assert telur["omzet"] > 0


def test_ringkas_penjualan_laba_kotor(
    warung_b, produk_tes
):
    from app.db.transaksi import ringkas_penjualan

    buat_transaksi(
        warung_b,
        [
            ItemKeranjang(
                produk_id=produk_tes,
                jumlah=2,
            )
        ],
        "tunai",
        10000,
    )

    hasil = ringkas_penjualan(
        warung_b,
        "2000-01-01",
        "2100-01-01",
    )

    assert len(hasil) == 1

    barang = hasil[0]

    assert barang["produk_id"] == produk_tes
    assert barang["terjual"] == 2
    assert barang["omzet"] == 10000

    modal = 2 * 3000

    assert barang["laba_kotor"] == (
        barang["omzet"] - modal
    )


def test_ringkas_penjualan_isolasi(
    warung_a, warung_b
):
    from app.db.transaksi import ringkas_penjualan

    hasil_a = ringkas_penjualan(
        warung_a,
        "2000-01-01",
        "2100-01-01",
    )

    hasil_b = ringkas_penjualan(
        warung_b,
        "2000-01-01",
        "2100-01-01",
    )

    assert len(hasil_a) > 0
    assert hasil_b == []

def test_ringkas_penjualan_batas_wib(
    warung_b, produk_tes
):
    from app.db.transaksi import ringkas_penjualan

    data = [
        ("2026-12-25T16:59:59+00:00", 1),
        ("2026-12-25T17:00:00+00:00", 2),
        ("2026-12-26T16:59:59+00:00", 3),
        ("2026-12-26T17:00:00+00:00", 1),
    ]

    for waktu, jumlah in data:
        hasil = buat_transaksi(
            warung_b,
            [
                ItemKeranjang(
                    produk_id=produk_tes,
                    jumlah=jumlah,
                )
            ],
            "tunai",
            50000,
        )

        with transaksi() as conn:
            conn.execute(
                text("""
                    UPDATE transaksi
                    SET dibuat_pada = :waktu
                    WHERE nomor_struk = :nomor
                      AND warung_id = :warung_id
                """),
                {
                    "waktu": datetime.fromisoformat(waktu),
                    "nomor": hasil["nomor_struk"],
                    "warung_id": warung_b,
                },
            )

    hasil = ringkas_penjualan(
        warung_b,
        "2026-12-26",
        "2026-12-26",
    )

    assert len(hasil) == 1
    assert hasil[0]["terjual"] == 5
    assert hasil[0]["omzet"] == 25000
    assert hasil[0]["laba_kotor"] == 10000