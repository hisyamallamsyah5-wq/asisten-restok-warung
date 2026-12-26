"""Tes endpoint katalog dan barang (Tugas S6a).

Tes isolasi antarwarung ada di tests/test_isolasi.py.

Pemilik: Isam.
"""

from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.database import transaksi
from app.main import app

ID_ASAL = str(uuid4())
UBAH = {"harga_jual": 6000, "harga_beli_terakhir": 4000, "stok_minimum": 3}

# Semua endpoint S6a: metode, alamat, dan body yang bentuknya benar.
ENDPOINT = [
    ("GET", "/api/katalog", None),
    ("POST", "/api/produk", {"katalog_id": ID_ASAL, "stok": 10, **UBAH}),
    ("PUT", f"/api/produk/{ID_ASAL}", UBAH),
    ("DELETE", f"/api/produk/{ID_ASAL}", None),
]


@pytest.fixture
def pemilik(login_tes):
    return login_tes("pemilik")


@pytest.fixture
def barang_nonaktif():
    """Satu barang katalog nonaktif, dihapus lagi setelah tes."""
    barang = str(uuid4())
    with transaksi() as conn:
        conn.execute(text("""
            INSERT INTO katalog_barang (id, nama, kategori, satuan, aktif)
            VALUES (:id, :nama, 'Tes', 'pcs', false)
        """), {"id": barang, "nama": f"Barang nonaktif {barang}"})
    yield barang
    with transaksi() as conn:
        conn.execute(text("DELETE FROM katalog_barang WHERE id = :id"), {"id": barang})


def isi_barang(client, **ganti) -> dict:
    katalog_id = client.get("/api/katalog").json()[0]["id"]
    return {"katalog_id": katalog_id, "harga_jual": 5000, "harga_beli_terakhir": 3000,
            "stok": 10, "stok_minimum": 2, **ganti}


def tambah(client, **ganti) -> dict:
    respons = client.post("/api/produk", json=isi_barang(client, **ganti))
    assert respons.status_code == 201, respons.text
    return respons.json()


# --- hak akses ---


@pytest.mark.parametrize("metode, alamat, body", ENDPOINT)
def test_tanpa_login_ditolak(metode, alamat, body):
    assert TestClient(app).request(metode, alamat, json=body).status_code == 401


@pytest.mark.parametrize("metode, alamat, body", ENDPOINT)
def test_kasir_ditolak(login_tes, metode, alamat, body):
    respons = login_tes("kasir").request(metode, alamat, json=body)
    assert (respons.status_code, respons.json()) == (403, {"error": "Khusus pemilik"})


@pytest.mark.parametrize("peran", ["penyalur", "pengelola"])
def test_agen_dan_pengelola_tidak_bisa_mengurus_barang_warung(login_tes, peran):
    client = login_tes(peran)
    for metode, alamat, body in ENDPOINT[1:]:
        assert client.request(metode, alamat, json=body).status_code == 403


# --- katalog ---


@pytest.mark.parametrize("peran, melihat_nonaktif", [
    ("pemilik", False), ("penyalur", False), ("pengelola", True),
])
def test_katalog_per_peran(login_tes, barang_nonaktif, peran, melihat_nonaktif):
    respons = login_tes(peran).get("/api/katalog")
    assert respons.status_code == 200
    katalog = respons.json()
    assert len(katalog) > 1
    assert set(katalog[0]) == {"id", "nama", "kategori", "satuan", "aktif"}
    assert (barang_nonaktif in [b["id"] for b in katalog]) is melihat_nonaktif


# --- barang ---


def test_tambah_barang_muncul_di_daftar(pemilik):
    barang = tambah(pemilik)
    assert (barang["harga_jual"], barang["stok"], barang["stok_minimum"]) == (5000, 10, 2)
    assert pemilik.get("/api/produk").json() == [barang]


@pytest.mark.parametrize("ganti", [
    {"harga_jual": -1},
    {"stok": -1},
    {"stok": 1.5},
    {"harga_jual": None},
    {"katalog_id": ID_ASAL},
    {"katalog_id": "bukan-uuid"},
])
def test_tambah_isian_salah(pemilik, ganti):
    respons = pemilik.post("/api/produk", json=isi_barang(pemilik, **ganti))
    assert respons.status_code == 400
    assert respons.json()["error"].startswith("Validasi: ")
    assert pemilik.get("/api/produk").json() == []


def test_tambah_barang_yang_sama_dua_kali(pemilik):
    barang = tambah(pemilik)
    respons = pemilik.post("/api/produk", json=isi_barang(pemilik, stok=99))
    assert (respons.status_code, respons.json()) == (409, {"error": "Barang sudah ada di warung"})
    assert pemilik.get("/api/produk").json() == [barang]


def test_ubah_barang_tidak_mengubah_stok(pemilik):
    barang = tambah(pemilik)
    respons = pemilik.put(f"/api/produk/{barang['id']}", json={**UBAH, "stok": 999})
    assert (respons.status_code, respons.json()) == (200, {**barang, **UBAH})


def test_ubah_angka_negatif_ditolak(pemilik):
    barang = tambah(pemilik)
    respons = pemilik.put(f"/api/produk/{barang['id']}", json={**UBAH, "harga_jual": -1})
    assert respons.status_code == 400
    assert pemilik.get("/api/produk").json() == [barang]


@pytest.mark.parametrize("produk_id", [ID_ASAL, "bukan-uuid"])
def test_barang_tidak_ada(pemilik, produk_id):
    for respons in (pemilik.put(f"/api/produk/{produk_id}", json=UBAH),
                    pemilik.delete(f"/api/produk/{produk_id}")):
        assert (respons.status_code, respons.json()) == (404, {"error": "Barang tidak ditemukan"})


def test_hapus_lalu_tambah_lagi(pemilik):
    barang = tambah(pemilik)
    alamat = f"/api/produk/{barang['id']}"
    respons = pemilik.delete(alamat)
    assert (respons.status_code, respons.json()) == (200, {"ok": True})
    assert pemilik.get("/api/produk").json() == []
    assert pemilik.delete(alamat).status_code == 404
    assert tambah(pemilik, stok=4) == {**barang, "stok": 4}


def test_struk_lama_tetap_terbuka_setelah_barang_dihapus(pemilik):
    barang = tambah(pemilik)
    jual = pemilik.post("/api/transaksi", json={
        "items": [{"produk_id": barang["id"], "jumlah": 2}],
        "metode": "tunai", "uang_diterima": 10000})
    assert jual.status_code == 200, jual.text
    alamat = f"/api/struk/{jual.json()['nomor_struk']}"
    sebelum = pemilik.get(alamat)
    assert sebelum.status_code == 200 and barang["nama"] in sebelum.text

    assert pemilik.delete(f"/api/produk/{barang['id']}").status_code == 200
    sesudah = TestClient(app).get(alamat)       # struk publik, tanpa login
    assert (sesudah.status_code, sesudah.json()) == (200, sebelum.json())
