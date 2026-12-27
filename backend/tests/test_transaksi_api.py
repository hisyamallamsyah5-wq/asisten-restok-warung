
"""Tes integrasi endpoint transaksi kasir (Tugas S2)."""

import pytest

from fastapi.testclient import TestClient
from sqlalchemy import text

from app.database import transaksi
from app.main import app


@pytest.fixture
def produk_api(warung_b):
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


def payload_transaksi(
    produk_id: str,
    jumlah: int = 2,
    uang: int = 15000,
) -> dict:
    return {
        "items": [
            {
                "produk_id": produk_id,
                "jumlah": jumlah,
            }
        ],
        "metode": "tunai",
        "uang_diterima": uang,
    }


def test_produk_tanpa_login():
    client = TestClient(app)

    respons = client.get("/api/produk")

    assert respons.status_code == 401


def test_transaksi_tanpa_login(produk_api):
    client = TestClient(app)

    respons = client.post(
        "/api/transaksi",
        json=payload_transaksi(produk_api),
    )

    assert respons.status_code == 401


def test_pemilik_melihat_harga_beli(
    login_tes,
    produk_api,
):
    client = login_tes("pemilik")

    respons = client.get("/api/produk")

    assert respons.status_code == 200

    produk = respons.json()

    assert len(produk) == 1
    assert produk[0]["id"] == produk_api
    assert produk[0]["harga_jual"] == 5000
    assert produk[0]["harga_beli_terakhir"] == 3000
    assert produk[0]["stok"] == 10


def test_kasir_tidak_melihat_harga_beli(
    login_tes,
    produk_api,
):
    client = login_tes("kasir")

    respons = client.get("/api/produk")

    assert respons.status_code == 200

    produk = respons.json()

    assert len(produk) == 1
    assert produk[0]["id"] == produk_api
    assert produk[0]["harga_jual"] == 5000
    assert produk[0]["harga_beli_terakhir"] is None


@pytest.mark.parametrize(
    "peran",
    ["penyalur", "pengelola"],
)
def test_peran_lain_dilarang_melihat_produk(
    login_tes,
    peran,
):
    client = login_tes(peran)

    respons = client.get("/api/produk")

    assert respons.status_code == 403
    assert respons.json() == {
        "error": "Khusus warung"
    }


@pytest.mark.parametrize(
    "peran",
    ["penyalur", "pengelola"],
)
def test_peran_lain_dilarang_transaksi(
    login_tes,
    produk_api,
    peran,
):
    client = login_tes(peran)

    respons = client.post(
        "/api/transaksi",
        json=payload_transaksi(produk_api),
    )

    assert respons.status_code == 403
    assert respons.json() == {
        "error": "Khusus warung"
    }


@pytest.mark.parametrize(
    "peran",
    ["pemilik", "kasir"],
)
def test_transaksi_berhasil(
    login_tes,
    produk_api,
    peran,
):
    client = login_tes(peran)

    respons = client.post(
        "/api/transaksi",
        json=payload_transaksi(produk_api),
    )

    assert respons.status_code == 200

    hasil = respons.json()

    assert set(hasil) == {
        "nomor_struk",
        "total",
        "kembalian",
    }

    assert hasil["total"] == 10000
    assert hasil["kembalian"] == 5000

    produk = client.get("/api/produk").json()

    assert produk[0]["stok"] == 8


def test_transaksi_stok_tidak_cukup(
    login_tes,
    produk_api,
):
    client = login_tes("kasir")

    respons = client.post(
        "/api/transaksi",
        json=payload_transaksi(
            produk_api,
            jumlah=11,
            uang=100000,
        ),
    )

    assert respons.status_code == 409
    assert respons.json()["error"].startswith(
        "Stok tidak cukup:"
    )

    produk = client.get("/api/produk").json()

    assert produk[0]["stok"] == 10


def test_transaksi_uang_kurang(
    login_tes,
    produk_api,
):
    client = login_tes("kasir")

    respons = client.post(
        "/api/transaksi",
        json=payload_transaksi(
            produk_api,
            jumlah=2,
            uang=5000,
        ),
    )

    assert respons.status_code == 400
    assert respons.json() == {
        "error": "Uang kurang"
    }

    produk = client.get("/api/produk").json()

    assert produk[0]["stok"] == 10


def test_transaksi_jumlah_tidak_valid(
    login_tes,
    produk_api,
):
    client = login_tes("kasir")

    respons = client.post(
        "/api/transaksi",
        json=payload_transaksi(
            produk_api,
            jumlah=0,
        ),
    )

    assert respons.status_code == 400
    assert "error" in respons.json()


def test_transaksi_metode_tidak_valid(
    login_tes,
    produk_api,
):
    client = login_tes("kasir")

    data = payload_transaksi(produk_api)
    data["metode"] = "metode_salah"

    respons = client.post(
        "/api/transaksi",
        json=data,
    )

    assert respons.status_code == 400
    assert "error" in respons.json()


def test_struk_bisa_diakses_tanpa_login(
    login_tes,
    produk_api,
):
    client = login_tes("kasir")

    respons = client.post(
        "/api/transaksi",
        json=payload_transaksi(produk_api),
    )

    assert respons.status_code == 200

    nomor = respons.json()["nomor_struk"]

    client_publik = TestClient(app)

    struk = client_publik.get(
        f"/api/struk/{nomor}"
    )

    assert struk.status_code == 200

    hasil = struk.json()

    assert hasil["nama_warung"]
    assert hasil["nomor_struk"] == nomor
    assert hasil["total"] == 10000
    assert hasil["uang_diterima"] == 15000
    assert hasil["kembalian"] == 5000
    assert hasil["metode"] == "tunai"
    assert hasil["dibuat_pada"].endswith("Z")

    assert len(hasil["items"]) == 1

    item = hasil["items"][0]

    assert item["jumlah"] == 2
    assert item["harga_jual"] == 5000
    assert item["subtotal"] == 10000

    assert set(item) == {
        "nama",
        "jumlah",
        "harga_jual",
        "subtotal",
    }


def test_struk_tidak_ditemukan():
    client = TestClient(app)

    respons = client.get(
        "/api/struk/TRX-20000101-0001-ABC123"
    )

    assert respons.status_code == 404
    assert respons.json() == {
        "error": "Struk tidak ditemukan"
    }

def test_terima_barang_api_berhasil(
    login_tes, produk_api
):
    client = login_tes("pemilik")

    respons = client.post(
        f"/api/produk/{produk_api}/terima",
        json={"jumlah": 5},
    )

    assert respons.status_code == 200

    produk = respons.json()

    assert produk["id"] == produk_api
    assert produk["stok"] == 15
    assert produk["harga_jual"] == 5000
    assert produk["harga_beli_terakhir"] == 3000


@pytest.mark.parametrize("jumlah", [0, -1])
def test_terima_barang_api_jumlah_invalid(
    login_tes, produk_api, jumlah
):
    client = login_tes("pemilik")

    respons = client.post(
        f"/api/produk/{produk_api}/terima",
        json={"jumlah": jumlah},
    )

    assert respons.status_code == 400

    produk = client.get("/api/produk").json()

    assert produk[0]["stok"] == 10


def test_terima_barang_api_tanpa_login(produk_api):
    client = TestClient(app)

    respons = client.post(
        f"/api/produk/{produk_api}/terima",
        json={"jumlah": 5},
    )

    assert respons.status_code == 401


@pytest.mark.parametrize(
    "peran",
    ["kasir", "penyalur", "pengelola"],
)
def test_terima_barang_api_bukan_pemilik(
    login_tes, produk_api, peran
):
    client = login_tes(peran)

    respons = client.post(
        f"/api/produk/{produk_api}/terima",
        json={"jumlah": 5},
    )

    assert respons.status_code == 403
    assert respons.json() == {
        "error": "Khusus pemilik"
    }