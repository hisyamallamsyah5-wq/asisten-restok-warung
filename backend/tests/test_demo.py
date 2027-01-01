"""Tes endpoint reset data demo (Tugas S5b).

Pemilik: Syahla.
"""

import pytest

from fastapi.testclient import TestClient

from app.main import app


def test_reset_demo_tanpa_login():
    client = TestClient(app)

    respons = client.post("/api/demo/reset")

    assert respons.status_code == 401


@pytest.mark.parametrize(
    "peran", ["kasir", "penyalur", "pengelola"]
)
def test_reset_demo_bukan_pemilik(
    login_tes, peran
):
    client = login_tes(peran)

    respons = client.post("/api/demo/reset")

    assert respons.status_code == 403


def test_reset_demo_warung_b(
    login_tes, warung_b
):
    client = login_tes(
        "pemilik",
        warung_id=warung_b,
    )

    respons = client.post("/api/demo/reset")

    assert respons.status_code == 403

    assert respons.json() == {
        "error": "Khusus warung demo"
    }

from sqlalchemy import text

from app.database import transaksi
from scripts.data_seed import buat_data_seed
from scripts.seed import isi_ulang_demo


def test_reset_mengembalikan_data_demo(
    login_tes, warung_a
):
    data = buat_data_seed(42)

    produk = data["produk"][0]

    agen = next(
        p for p in data["penyalur"]
        if p["status"] == "terverifikasi"
    )

    produk_id = str(produk["id"])
    agen_id = str(agen["id"])

    client = login_tes(
        "pemilik",
        warung_id=warung_a,
    )

    try:
        # Simulasikan perubahan data demo.
        with transaksi() as conn:
            conn.execute(
                text("""
                    UPDATE produk
                    SET stok = stok + 100
                    WHERE id = :id
                      AND warung_id = :warung_id
                """),
                {
                    "id": produk_id,
                    "warung_id": warung_a,
                },
            )

            conn.execute(
                text("""
                    UPDATE penyalur
                    SET status = 'ditolak',
                        alasan_tolak = 'Tes reset'
                    WHERE id = :id
                """),
                {"id": agen_id},
            )

        # Jalankan endpoint reset.
        respons = client.post("/api/demo/reset")

        assert respons.status_code == 200
        assert respons.json() == {"ok": True}

        # Periksa hasil reset.
        with transaksi() as conn:
            stok = conn.execute(
                text("""
                    SELECT stok
                    FROM produk
                    WHERE id = :id
                      AND warung_id = :warung_id
                """),
                {
                    "id": produk_id,
                    "warung_id": warung_a,
                },
            ).scalar_one()

            hasil_agen = conn.execute(
                text("""
                    SELECT status, alasan_tolak
                    FROM penyalur
                    WHERE id = :id
                """),
                {"id": agen_id},
            ).mappings().one()

            jumlah_produk = conn.execute(
                text("""
                    SELECT COUNT(*)
                    FROM produk
                    WHERE warung_id = :warung_id
                """),
                {"warung_id": warung_a},
            ).scalar_one()

            jumlah_transaksi = conn.execute(
                text("""
                    SELECT COUNT(*)
                    FROM transaksi
                    WHERE warung_id = :warung_id
                """),
                {"warung_id": warung_a},
            ).scalar_one()

        assert stok == produk["stok"]

        assert hasil_agen["status"] == "terverifikasi"
        assert hasil_agen["alasan_tolak"] == agen["alasan_tolak"]

        assert jumlah_produk == len(data["produk"])
        assert jumlah_transaksi == len(data["transaksi"])

        # Sesi pemilik harus tetap berlaku.
        respons = client.get("/api/produk")

        assert respons.status_code == 200

    finally:
        # Bersihkan data demo setelah tes,
        # termasuk ketika assertion gagal.
        with transaksi() as conn:
            isi_ulang_demo(conn, buat_data_seed(42))

def test_reset_tidak_mengubah_data_lain(
    login_tes, warung_a, warung_b
):
    from uuid import uuid4

    data = buat_data_seed(42)

    katalog_id = str(data["produk"][0]["katalog_id"])
    agen_id = str(uuid4())
    identitas = uuid4().hex

    client_b = login_tes("pemilik", warung_id=warung_b)
    client_a = login_tes("pemilik", warung_id=warung_a)

    def baca_data():
        with transaksi() as conn:
            produk = conn.execute(
                text("""
                    SELECT *
                    FROM produk
                    WHERE warung_id = :id
                    ORDER BY id
                """),
                {"id": warung_b},
            ).mappings().all()

            penjualan = conn.execute(
                text("""
                    SELECT *
                    FROM transaksi
                    WHERE warung_id = :id
                    ORDER BY id
                """),
                {"id": warung_b},
            ).mappings().all()

            harga_agen = conn.execute(
                text("""
                    SELECT *
                    FROM harga_penyalur
                    WHERE penyalur_id = :id
                    ORDER BY katalog_id
                """),
                {"id": agen_id},
            ).mappings().all()

        return {
            "produk": produk,
            "transaksi": penjualan,
            "harga_agen": harga_agen,
        }

    try:
        with transaksi() as conn:
            produk_id = conn.execute(
                text("""
                    INSERT INTO produk (
                        warung_id, katalog_id,
                        harga_jual, harga_beli_terakhir,
                        stok, stok_minimum
                    )
                    VALUES (
                        :warung_id, :katalog_id,
                        5000, 3000, 10, 2
                    )
                    RETURNING id
                """),
                {
                    "warung_id": warung_b,
                    "katalog_id": katalog_id,
                },
            ).scalar_one()

            conn.execute(
                text("""
                    INSERT INTO penyalur (
                        id, nama, telepon, email,
                        nib, alamat, status,
                        aktif, demo
                    )
                    VALUES (
                        :id, :nama, :telepon, :email,
                        :nib, :alamat, 'terverifikasi',
                        true, false
                    )
                """),
                {
                    "id": agen_id,
                    "nama": f"Agen Tes {identitas}",
                    "telepon": "081234567890",
                    "email": f"{identitas}@example.com",
                    "nib": str(uuid4().int % 10**13).zfill(13),
                    "alamat": "Jl. Pengujian",
                },
            )

            conn.execute(
                text("""
                    INSERT INTO harga_penyalur (
                        penyalur_id, katalog_id,
                        harga, minimal_order
                    )
                    VALUES (
                        :penyalur_id, :katalog_id,
                        4321, 1
                    )
                """),
                {
                    "penyalur_id": agen_id,
                    "katalog_id": katalog_id,
                },
            )

        # Buat transaksi milik warung B.
        respons = client_b.post(
            "/api/transaksi",
            json={
                "items": [
                    {
                        "produk_id": str(produk_id),
                        "jumlah": 2,
                    }
                ],
                "metode": "tunai",
                "uang_diterima": 15000,
            },
        )

        assert respons.status_code == 200

        sebelum = baca_data()

        assert len(sebelum["produk"]) == 1
        assert len(sebelum["transaksi"]) == 1
        assert len(sebelum["harga_agen"]) == 1

        # Hanya warung demo yang melakukan reset.
        respons = client_a.post("/api/demo/reset")

        assert respons.status_code == 200

        sesudah = baca_data()

        # Seluruh data yang diperiksa harus sama persis.
        assert sesudah == sebelum

    finally:
        with transaksi() as conn:
            conn.execute(
                text("""
                    DELETE FROM harga_penyalur
                    WHERE penyalur_id = :id
                """),
                {"id": agen_id},
            )

            conn.execute(
                text("""
                    DELETE FROM penyalur
                    WHERE id = :id
                """),
                {"id": agen_id},
            )

def test_reset_demo_rollback(
    login_tes, warung_a, monkeypatch
):
    from app.routers import demo

    data = buat_data_seed(42)
    produk_id = str(data["produk"][0]["id"])

    client = login_tes(
        "pemilik",
        warung_id=warung_a,
    )

    def baca_stok():
        with transaksi() as conn:
            return conn.execute(
                text("""
                    SELECT stok
                    FROM produk
                    WHERE id = :id
                      AND warung_id = :warung_id
                """),
                {
                    "id": produk_id,
                    "warung_id": warung_a,
                },
            ).scalar_one()

    stok_sebelum = baca_stok()

    def reset_gagal(conn, data):
        conn.execute(
            text("""
                UPDATE produk
                SET stok = stok + 100
                WHERE id = :id
            """),
            {"id": produk_id},
        )

        raise RuntimeError("Simulasi reset gagal")

    monkeypatch.setattr(
        demo,
        "isi_ulang_demo",
        reset_gagal,
    )

    with TestClient(
        app,
        raise_server_exceptions=False,
        cookies=client.cookies,
    ) as client_tes:
        respons = client_tes.post("/api/demo/reset")

    assert respons.status_code == 500
    assert baca_stok() == stok_sebelum

def test_reset_demo_detail(
    login_tes, warung_a
):
    data = buat_data_seed(42)

    agen = data["penyalur"][0]
    harga = data["harga_penyalur"][0]
    wilayah = data["wilayah_penyalur"][0]
    katalog = data["katalog_barang"][0]

    client = login_tes(
        "pemilik",
        warung_id=warung_a,
    )

    p_agen = {"id": agen["id"]}

    p_harga = {
        "penyalur_id": harga["penyalur_id"],
        "katalog_id": harga["katalog_id"],
    }

    p_wilayah = {
        "penyalur_id": wilayah["penyalur_id"],
        "wilayah_id": wilayah["wilayah_id"],
    }

    p_katalog = {"id": katalog["id"]}

    try:
        with transaksi() as conn:
            conn.execute(
                text("""
                    UPDATE penyalur
                    SET nama = 'Agen Diubah'
                    WHERE id = :id
                """),
                p_agen,
            )

            conn.execute(
                text("""
                    UPDATE harga_penyalur
                    SET harga = harga + 1000
                    WHERE penyalur_id = :penyalur_id
                      AND katalog_id = :katalog_id
                """),
                p_harga,
            )

            conn.execute(
                text("""
                    UPDATE wilayah_penyalur
                    SET ongkir = ongkir + 1000
                    WHERE penyalur_id = :penyalur_id
                      AND wilayah_id = :wilayah_id
                """),
                p_wilayah,
            )

            conn.execute(
                text("""
                    UPDATE katalog_barang
                    SET aktif = NOT aktif
                    WHERE id = :id
                """),
                p_katalog,
            )

        respons = client.post("/api/demo/reset")

        assert respons.status_code == 200

        with transaksi() as conn:
            nama = conn.execute(
                text("""
                    SELECT nama FROM penyalur
                    WHERE id = :id
                """),
                p_agen,
            ).scalar_one()

            harga_akhir = conn.execute(
                text("""
                    SELECT harga FROM harga_penyalur
                    WHERE penyalur_id = :penyalur_id
                      AND katalog_id = :katalog_id
                """),
                p_harga,
            ).scalar_one()

            ongkir = conn.execute(
                text("""
                    SELECT ongkir FROM wilayah_penyalur
                    WHERE penyalur_id = :penyalur_id
                      AND wilayah_id = :wilayah_id
                """),
                p_wilayah,
            ).scalar_one()

            aktif = conn.execute(
                text("""
                    SELECT aktif FROM katalog_barang
                    WHERE id = :id
                """),
                p_katalog,
            ).scalar_one()

        assert nama == agen["nama"]
        assert harga_akhir == harga["harga"]
        assert ongkir == wilayah["ongkir"]
        assert aktif == katalog["aktif"]

    finally:
        with transaksi() as conn:
            isi_ulang_demo(conn, buat_data_seed(42))