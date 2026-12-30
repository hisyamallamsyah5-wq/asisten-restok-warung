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

def test_terima_barang_antarwarung(
    warung_a, warung_b
):
    from app.db.produk import ambil_stok, terima_barang
    from app.errors import TidakDitemukan

    produk = ambil_stok(warung_a)[0]

    with pytest.raises(TidakDitemukan):
        terima_barang(
            warung_b,
            produk.id,
            10,
        )

    hasil = ambil_stok(
        warung_a,
        [produk.id],
    )[0]

    assert hasil.stok == produk.stok


def test_terima_barang_api_antarwarung(
    warung_a, warung_b, login_tes
):
    from app.db.produk import ambil_stok

    produk = ambil_stok(warung_a)[0]

    client = login_tes(
        "pemilik",
        warung_id=warung_b,
    )

    respons = client.post(
        f"/api/produk/{produk.id}/terima",
        json={
            "jumlah": 10,
            "warung_id": warung_a,
        },
    )

    assert respons.status_code == 404
    assert respons.json() == {
        "error": "Barang tidak ditemukan"
    }

    hasil = ambil_stok(
        warung_a,
        [produk.id],
    )[0]

    assert hasil.stok == produk.stok


def test_ubah_harga_jual_antarwarung(
    warung_a, warung_b
):
    from app.db.produk import ambil_stok, ubah_harga_jual
    from app.errors import TidakDitemukan

    produk = ambil_stok(warung_a)[0]

    with pytest.raises(TidakDitemukan):
        ubah_harga_jual(
            warung_b,
            produk.id,
            9999,
        )

    hasil = ambil_stok(
        warung_a,
        [produk.id],
    )[0]

    assert hasil.harga_jual == produk.harga_jual

def test_isolasi_wilayah_penyalur_s3(
    warung_a, warung_b, login_tes
):
    from uuid import uuid4

    from app.db.banding import (
        daftar_penyalur_layak,
        bandingkan_penyalur,
    )
    from app.db.produk import ambil_stok
    from app.schemas import KebutuhanBarang

    # Wilayah baru tanpa Agen yang melayani.
    wilayah_baru = str(uuid4())

    with transaksi() as conn:
        wilayah_lama = conn.execute(
            text("""
                SELECT wilayah_id
                FROM warung
                WHERE id = :id
            """),
            {"id": warung_b},
        ).scalar_one()

        conn.execute(
            text("""
                INSERT INTO wilayah (id, nama)
                VALUES (:id, :nama)
            """),
            {
                "id": wilayah_baru,
                "nama": f"Wilayah Tes {uuid4().hex}",
            },
        )

        conn.execute(
            text("""
                UPDATE warung
                SET wilayah_id = :wilayah_id
                WHERE id = :warung_id
            """),
            {
                "wilayah_id": wilayah_baru,
                "warung_id": warung_b,
            },
        )

    try:
        katalog_id = ambil_stok(warung_a)[0].katalog_id

        kebutuhan = [
            KebutuhanBarang(
                katalog_id=katalog_id,
                jumlah=30,
            )
        ]

        assert daftar_penyalur_layak(warung_a)
        assert daftar_penyalur_layak(warung_b) == []

        assert bandingkan_penyalur(
            warung_b,
            kebutuhan,
        ) == []

        client = login_tes(
            "pemilik",
            warung_id=warung_b,
        )

        respons = client.get(
            "/api/penyalur",
            params={"warung_id": warung_a},
        )

        assert respons.status_code == 200
        assert respons.json() == []

        respons = client.post(
            "/api/penyalur/banding",
            json={
                "warung_id": warung_a,
                "barang": [
                    item.model_dump()
                    for item in kebutuhan
                ],
            },
        )

        assert respons.status_code == 200
        assert respons.json() == []

    finally:
        with transaksi() as conn:
            conn.execute(
                text("""
                    UPDATE warung
                    SET wilayah_id = :wilayah_id
                    WHERE id = :warung_id
                """),
                {
                    "wilayah_id": wilayah_lama,
                    "warung_id": warung_b,
                },
            )

            conn.execute(
                text("""
                    DELETE FROM wilayah
                    WHERE id = :id
                """),
                {"id": wilayah_baru},
            )


def test_isolasi_detail_laporan_s3(
    warung_a, warung_b, login_tes
):
    from uuid import uuid4

    from app.db.laporan import (
        simpan_laporan,
        ambil_laporan,
    )

    run_id = str(uuid4())

    with transaksi() as conn:
        conn.execute(
            text("""
                INSERT INTO run_agen (
                    id, warung_id, perintah
                )
                VALUES (
                    :id, :warung_id, 'Tes isolasi laporan'
                )
            """),
            {
                "id": run_id,
                "warung_id": warung_a,
            },
        )

    try:
        laporan = simpan_laporan(
            warung_a,
            run_id,
            "2026-12-01",
            "2026-12-07",
            "Laporan khusus warung A",
        )

        laporan_id = laporan["id"]

        assert ambil_laporan(
            warung_a,
            laporan_id,
        ) is not None

        assert ambil_laporan(
            warung_b,
            laporan_id,
        ) is None

        client = login_tes(
            "pemilik",
            warung_id=warung_b,
        )

        respons = client.get(
            f"/api/laporan/{laporan_id}"
        )

        assert respons.status_code == 404

        assert respons.json() == {
            "error": "Laporan tidak ditemukan"
        }

        respons = client.get(
            "/api/laporan",
            params={"warung_id": warung_a},
        )

        assert respons.status_code == 200
        assert respons.json() == []

    finally:
        with transaksi() as conn:
            conn.execute(
                text("""
                    DELETE FROM laporan
                    WHERE run_id = :run_id
                """),
                {"run_id": run_id},
            )

            conn.execute(
                text("""
                    DELETE FROM run_agen
                    WHERE id = :run_id
                """),
                {"run_id": run_id},
            )

from tests.test_persetujuan import data_aksi, mock_aksi


@pytest.mark.parametrize(
    "tindakan", ["setujui", "tolak"]
)
def test_isolasi_aksi_s4(
    login_tes,
    warung_a,
    warung_b,
    data_aksi,
    mock_aksi,
    tindakan,
):
    aksi_id = data_aksi["aksi_id"]

    client = login_tes(
        "pemilik",
        warung_id=warung_a,
    )

    respons = client.post(
        f"/api/aksi/{aksi_id}/{tindakan}",
        json={
            "alasan": "Terlalu mahal",
            "warung_id": warung_b,
        },
    )

    assert respons.status_code == 404

    with transaksi() as conn:
        status = conn.execute(
            text("""
                SELECT status
                FROM aksi_tertunda
                WHERE id = :id
                  AND warung_id = :warung_id
            """),
            {
                "id": aksi_id,
                "warung_id": warung_b,
            },
        ).scalar_one()

    assert status == "menunggu"
