"""Tes isolasi antarwarung: warung B tidak bisa membaca atau mengubah data warung A,
Agen B tidak bisa membaca atau mengubah data Agen A, dan pengelola tidak bisa membaca data usaha warung.

Satu tes per endpoint yang memakai ID, hasilnya harus 404 (Tugas S5a, ditambah di S2, S3, S4, S5b, S6, N3).
Lihat docs/kontrak.md bagian 5.
"""


import pytest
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


def test_warung_b_tidak_melihat_produk_warung_a(
    login_tes,
    warung_a,
):
    client = login_tes("pemilik")

    with transaksi() as conn:
        produk_a = conn.execute(
            text("""
                SELECT CAST(id AS text)
                FROM produk
                WHERE warung_id = :warung_id
                  AND aktif
            """),
            {"warung_id": warung_a},
        ).scalars().all()

    assert len(produk_a) > 0

    respons = client.get("/api/produk")

    assert respons.status_code == 200
    assert respons.json() == []


def test_warung_b_tidak_bisa_menjual_produk_warung_a(
    login_tes,
    warung_a,
):
    client = login_tes("kasir")

    with transaksi() as conn:
        produk = conn.execute(
            text("""
                SELECT
                    CAST(id AS text) AS id,
                    stok
                FROM produk
                WHERE warung_id = :warung_id
                  AND aktif
                  AND stok > 0
                LIMIT 1
            """),
            {"warung_id": warung_a},
        ).mappings().one()

    respons = client.post(
        "/api/transaksi",
        json={
            "items": [
                {
                    "produk_id": produk["id"],
                    "jumlah": 1,
                }
            ],
            "metode": "tunai",
            "uang_diterima": 100000,
        },
    )

    assert respons.status_code == 400
    assert "error" in respons.json()

    with transaksi() as conn:
        stok_akhir = conn.execute(
            text("""
                SELECT stok
                FROM produk
                WHERE id = :id
                  AND warung_id = :warung_id
            """),
            {
                "id": produk["id"],
                "warung_id": warung_a,
            },
        ).scalar_one()

    assert stok_akhir == produk["stok"]


def test_warung_id_dari_body_diabaikan(
    login_tes,
    warung_a,
    warung_b,
):
    client = login_tes("kasir")

    with transaksi() as conn:
        katalog_id = conn.execute(
            text("""
                SELECT id
                FROM katalog_barang
                WHERE aktif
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

    respons = client.post(
        "/api/transaksi",
        json={
            "warung_id": warung_a,
            "items": [
                {
                    "produk_id": str(produk_id),
                    "jumlah": 1,
                }
            ],
            "metode": "tunai",
            "uang_diterima": 5000,
        },
    )

    assert respons.status_code == 200

    nomor = respons.json()["nomor_struk"]

    with transaksi() as conn:
        pemilik_transaksi = conn.execute(
            text("""
                SELECT CAST(warung_id AS text)
                FROM transaksi
                WHERE nomor_struk = :nomor
            """),
            {"nomor": nomor},
        ).scalar_one()

    assert pemilik_transaksi == warung_b
    assert pemilik_transaksi != warung_a


@pytest.mark.parametrize("metode", ["PUT", "DELETE"])
def test_warung_b_tidak_bisa_mengubah_atau_menghapus_produk_warung_a(
    login_tes,
    warung_a,
    metode,
):
    client = login_tes("pemilik")

    def baca_produk_a():
        with transaksi() as conn:
            return conn.execute(
                text("""
                    SELECT *
                    FROM produk
                    WHERE warung_id = :warung_id
                    ORDER BY id
                """),
                {"warung_id": warung_a},
            ).mappings().all()

    sebelum = baca_produk_a()
    produk_id = next(p["id"] for p in sebelum if p["aktif"])

    respons = client.request(
        metode,
        f"/api/produk/{produk_id}",
        json={
            "harga_jual": 1,
            "harga_beli_terakhir": 1,
            "stok_minimum": 1,
        },
    )

    assert respons.status_code == 404
    assert respons.json() == {"error": "Barang tidak ditemukan"}
    assert baca_produk_a() == sebelum


def test_warung_id_dari_body_diabaikan_saat_tambah_produk(
    login_tes,
    warung_a,
    warung_b,
):
    client = login_tes("pemilik")
    katalog_id = client.get("/api/katalog").json()[0]["id"]

    respons = client.post(
        "/api/produk",
        json={
            "warung_id": warung_a,
            "katalog_id": katalog_id,
            "harga_jual": 5000,
            "harga_beli_terakhir": 3000,
            "stok": 10,
            "stok_minimum": 2,
        },
    )

    assert respons.status_code == 201

    with transaksi() as conn:
        pemilik_produk = conn.execute(
            text("SELECT CAST(warung_id AS text) FROM produk WHERE id = :id"),
            {"id": respons.json()["id"]},
        ).scalar_one()

    assert pemilik_produk == warung_b
