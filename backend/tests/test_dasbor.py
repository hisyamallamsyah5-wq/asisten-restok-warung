"""Tes endpoint dasbor pemilik (Tugas S3)."""

from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.database import transaksi
from app.main import app


WIB = timezone(timedelta(hours=7))


@pytest.fixture
def data_dasbor(warung_a, warung_b):
    run_a = str(uuid4())
    run_b = str(uuid4())

    sekarang = datetime.now(WIB)

    awal = sekarang.replace(
        hour=0,
        minute=0,
        second=0,
        microsecond=0,
    )

    akhir = awal + timedelta(days=1)

    struk_a = f"TES-{uuid4().hex}"

    with transaksi() as conn:

        # Transaksi warung B di dalam dan luar hari WIB.
        data_transaksi = [
            (warung_b, 10000, awal),
            (
                warung_b,
                15000,
                akhir - timedelta(microseconds=1),
            ),
            (
                warung_b,
                50000,
                awal - timedelta(microseconds=1),
            ),
            (warung_b, 90000, akhir),
            (warung_a, 100000, sekarang),
        ]

        for index, (warung, total, waktu) in enumerate(
            data_transaksi
        ):
            nomor = (
                struk_a
                if index == 4
                else f"TES-{uuid4().hex}"
            )

            conn.execute(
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
                        :nomor,
                        'tunai',
                        :total,
                        :total,
                        0,
                        :waktu
                    )
                """),
                {
                    "warung_id": warung,
                    "nomor": nomor,
                    "total": total,
                    "waktu": waktu,
                },
            )

        # Tiga produk untuk menguji stok minimum.
        katalog = conn.execute(
            text("""
                SELECT id
                FROM katalog_barang
                WHERE aktif
                ORDER BY id
                LIMIT 3
            """)
        ).scalars().all()

        produk_menipis = None

        for index, (stok, aktif) in enumerate(
            [(1, True), (2, True), (0, False)]
        ):
            produk_id = conn.execute(
                text("""
                    INSERT INTO produk (
                        warung_id,
                        katalog_id,
                        harga_jual,
                        harga_beli_terakhir,
                        stok,
                        stok_minimum,
                        aktif
                    )
                    VALUES (
                        :warung_id,
                        :katalog_id,
                        5000,
                        3000,
                        :stok,
                        2,
                        :aktif
                    )
                    RETURNING CAST(id AS text)
                """),
                {
                    "warung_id": warung_b,
                    "katalog_id": katalog[index],
                    "stok": stok,
                    "aktif": aktif,
                },
            ).scalar_one()

            if index == 0:
                produk_menipis = produk_id

        # Run Asisten untuk menguji aksi tertunda.
        conn.execute(
            text("""
                INSERT INTO run_agen (
                    id, warung_id, perintah
                )
                VALUES
                    (:run_a, :warung_a, 'Tes dasbor A'),
                    (:run_b, :warung_b, 'Tes dasbor B')
            """),
            {
                "run_a": run_a,
                "run_b": run_b,
                "warung_a": warung_a,
                "warung_b": warung_b,
            },
        )

        data_aksi = [
            (warung_b, run_b, "menunggu"),
            (warung_b, run_b, "disetujui"),
            (warung_b, run_b, "ditolak"),
            (warung_a, run_a, "menunggu"),
        ]

        for warung, run_id, status in data_aksi:
            conn.execute(
                text("""
                    INSERT INTO aksi_tertunda (
                        warung_id,
                        run_id,
                        tool,
                        argumen,
                        status
                    )
                    VALUES (
                        :warung_id,
                        :run_id,
                        'ubah_harga_jual',
                        CAST('{}' AS jsonb),
                        :status
                    )
                """),
                {
                    "warung_id": warung,
                    "run_id": run_id,
                    "status": status,
                },
            )

    try:
        yield {
            "produk_menipis": produk_menipis,
        }

    finally:
        with transaksi() as conn:
            conn.execute(
                text("""
                    DELETE FROM aksi_tertunda
                    WHERE run_id IN (:run_a, :run_b)
                """),
                {
                    "run_a": run_a,
                    "run_b": run_b,
                },
            )

            conn.execute(
                text("""
                    DELETE FROM run_agen
                    WHERE id IN (:run_a, :run_b)
                """),
                {
                    "run_a": run_a,
                    "run_b": run_b,
                },
            )

            conn.execute(
                text("""
                    DELETE FROM transaksi
                    WHERE nomor_struk = :nomor
                        AND warung_id = :warung_id
                """),
                {
                    "nomor": struk_a,
                    "warung_id": warung_a,
                },
            )


def test_dasbor_pemilik(
    login_tes, data_dasbor, warung_a
):
    client = login_tes("pemilik")

    respons = client.get(
        "/api/dasbor",
        params={"warung_id": warung_a},
    )

    assert respons.status_code == 200

    hasil = respons.json()

    assert set(hasil) == {
        "omzet_hari_ini",
        "jumlah_transaksi_hari_ini",
        "stok_menipis",
        "aksi_menunggu",
    }

    assert hasil["omzet_hari_ini"] == 25000
    assert hasil["jumlah_transaksi_hari_ini"] == 2
    assert hasil["aksi_menunggu"] == 1

    assert len(hasil["stok_menipis"]) == 1

    produk = hasil["stok_menipis"][0]

    assert produk["id"] == data_dasbor["produk_menipis"]
    assert produk["stok"] == 1
    assert produk["stok_minimum"] == 2
    assert produk["harga_beli_terakhir"] == 3000


def test_dasbor_warung_kosong(login_tes):
    client = login_tes("pemilik")

    respons = client.get("/api/dasbor")

    assert respons.status_code == 200

    assert respons.json() == {
        "omzet_hari_ini": 0,
        "jumlah_transaksi_hari_ini": 0,
        "stok_menipis": [],
        "aksi_menunggu": 0,
    }


def test_dasbor_tanpa_login():
    client = TestClient(app)

    respons = client.get("/api/dasbor")

    assert respons.status_code == 401


@pytest.mark.parametrize(
    "peran",
    ["kasir", "penyalur", "pengelola"],
)
def test_dasbor_bukan_pemilik(login_tes, peran):
    client = login_tes(peran)

    respons = client.get("/api/dasbor")

    assert respons.status_code == 403