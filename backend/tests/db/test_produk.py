"""Tes untuk app/db/produk.py.

Pemilik: Syahla (ambil_stok, ubah_harga_jual, terima_barang), Isam (S6a).
"""

from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest
from sqlalchemy import text

from app.database import transaksi
from app.db.produk import buat_produk, nonaktifkan_produk, ubah_produk
from app.errors import SudahAda, TidakDitemukan, ValidasiGagal
from app.schemas import ProdukBaru, ProdukUbah
from scripts.data_seed import buat_data_seed

# Tanpa conftest.py (database_tes), tes berhenti sebelum menyentuh database mana pun.
pytestmark = pytest.mark.usefixtures("database_tes")

DATA = buat_data_seed(42)
TELUR = next(k for k in DATA["katalog_barang"] if k["nama"] == "Telur Ayam")

# --- buat_produk, ubah_produk, nonaktifkan_produk (Isam, S6a) ---


def buat_warung_kosong() -> str:
    with transaksi() as conn:
        return conn.execute(text("""
            INSERT INTO warung (nama, wilayah_id, alamat)
            VALUES ('Warung Tes', :wilayah_id, 'Jl. Tes') RETURNING CAST(id AS text)
        """), {"wilayah_id": DATA["wilayah"][0]["id"]}).scalar_one()


def hapus_warung(warung_id: str) -> None:
    milik = {"warung_id": warung_id}
    with transaksi() as conn:
        conn.execute(text("DELETE FROM transaksi WHERE warung_id = :warung_id"), milik)
        conn.execute(text("DELETE FROM produk WHERE warung_id = :warung_id"), milik)
        conn.execute(text("DELETE FROM warung WHERE id = :warung_id"), milik)


@pytest.fixture
def warung():
    """Warung baru yang kosong, supaya warung demo tidak berubah oleh tes ini."""
    warung_id = buat_warung_kosong()
    yield warung_id
    hapus_warung(warung_id)


@pytest.fixture
def warung_lain():
    warung_id = buat_warung_kosong()
    yield warung_id
    hapus_warung(warung_id)


def telur_baru(**ganti) -> ProdukBaru:
    isi = {"katalog_id": TELUR["id"], "harga_jual": 30000, "harga_beli_terakhir": 27000,
           "stok": 10, "stok_minimum": 5}
    return ProdukBaru(**{**isi, **ganti})


def baris_produk(warung_id: str) -> list[dict]:
    """Isi tabel apa adanya, termasuk barang yang sudah dihapus."""
    with transaksi() as conn:
        return [dict(b) for b in conn.execute(text("""
            SELECT CAST(id AS text) AS id, harga_jual, harga_beli_terakhir, stok, stok_minimum, aktif
            FROM produk WHERE warung_id = :warung_id
        """), {"warung_id": warung_id}).mappings()]


def test_tambah_barang(warung):
    p = buat_produk(warung, telur_baru())
    assert p.model_dump() == {
        "id": baris_produk(warung)[0]["id"], "katalog_id": TELUR["id"], "nama": "Telur Ayam",
        "kategori": TELUR["kategori"], "satuan": TELUR["satuan"], "harga_jual": 30000,
        "harga_beli_terakhir": 27000, "stok": 10, "stok_minimum": 5,
    }


@pytest.mark.parametrize("kolom", ["harga_jual", "harga_beli_terakhir", "stok", "stok_minimum"])
@pytest.mark.parametrize("nilai", [-1, 2_147_483_648])   # negatif, dan melebihi integer Postgres
def test_tambah_angka_tidak_wajar_ditolak(warung, kolom, nilai):
    with pytest.raises(ValidasiGagal):
        buat_produk(warung, telur_baru(**{kolom: nilai}))
    assert baris_produk(warung) == []


@pytest.mark.parametrize("katalog_id", [str(uuid4()), "bukan-uuid"])
def test_tambah_barang_di_luar_katalog_ditolak(warung, katalog_id):
    with pytest.raises(ValidasiGagal):
        buat_produk(warung, telur_baru(katalog_id=katalog_id))


def test_tambah_barang_katalog_nonaktif_ditolak(warung):
    katalog_id = str(uuid4())
    with transaksi() as conn:
        conn.execute(text("""
            INSERT INTO katalog_barang (id, nama, kategori, satuan, aktif)
            VALUES (:id, :nama, 'Tes', 'pcs', false)
        """), {"id": katalog_id, "nama": f"Barang Tes {katalog_id}"})
    try:
        with pytest.raises(ValidasiGagal):
            buat_produk(warung, telur_baru(katalog_id=katalog_id))
    finally:
        with transaksi() as conn:
            conn.execute(text("DELETE FROM katalog_barang WHERE id = :id"), {"id": katalog_id})


def test_tambah_barang_yang_sama_dua_kali(warung):
    buat_produk(warung, telur_baru())
    with pytest.raises(SudahAda):
        buat_produk(warung, telur_baru(harga_jual=99000, stok=999))
    semua = baris_produk(warung)
    assert len(semua) == 1
    assert (semua[0]["harga_jual"], semua[0]["stok"]) == (30000, 10)   # yang lama tidak tertimpa


def test_tambah_barang_yang_sama_bersamaan(warung):
    def coba(_):
        try:
            buat_produk(warung, telur_baru())
            return "berhasil"
        except SudahAda:
            return "sudah ada"

    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(coba, range(2))) == ["berhasil", "sudah ada"]


def test_dua_warung_boleh_punya_barang_yang_sama(warung, warung_lain):
    assert buat_produk(warung, telur_baru()).id != buat_produk(warung_lain, telur_baru()).id


def test_barang_yang_dihapus_aktif_lagi_saat_ditambah(warung):
    lama = buat_produk(warung, telur_baru())
    nonaktifkan_produk(warung, lama.id)
    baru = buat_produk(warung, telur_baru(harga_jual=32000, stok=3))
    assert baru.id == lama.id                       # baris lama dipakai lagi, bukan baris baru
    assert (baru.harga_jual, baru.stok) == (32000, 3)
    assert [b["aktif"] for b in baris_produk(warung)] == [True]


def test_ubah_barang_tidak_mengubah_stok(warung):
    lama = buat_produk(warung, telur_baru())
    baru = ubah_produk(warung, lama.id, ProdukUbah(
        harga_jual=31000, harga_beli_terakhir=28000, stok_minimum=8))
    assert baru.model_dump() == {**lama.model_dump(), "harga_jual": 31000,
                                 "harga_beli_terakhir": 28000, "stok_minimum": 8}
    assert baris_produk(warung)[0]["stok"] == 10


@pytest.mark.parametrize("kolom", ["harga_jual", "harga_beli_terakhir", "stok_minimum"])
def test_ubah_angka_negatif_ditolak(warung, kolom):
    p = buat_produk(warung, telur_baru())
    isi = {"harga_jual": 1, "harga_beli_terakhir": 1, "stok_minimum": 1, kolom: -1}
    with pytest.raises(ValidasiGagal):
        ubah_produk(warung, p.id, ProdukUbah(**isi))
    assert baris_produk(warung)[0]["harga_jual"] == 30000


def test_barang_yang_dihapus_dianggap_tidak_ada(warung):
    p = buat_produk(warung, telur_baru())
    nonaktifkan_produk(warung, p.id)
    with pytest.raises(TidakDitemukan):
        ubah_produk(warung, p.id, ProdukUbah(harga_jual=1, harga_beli_terakhir=1, stok_minimum=1))
    with pytest.raises(TidakDitemukan):
        nonaktifkan_produk(warung, p.id)


@pytest.mark.parametrize("produk_id", [str(uuid4()), "bukan-uuid"])
def test_id_yang_tidak_ada(warung, produk_id):
    with pytest.raises(TidakDitemukan):
        ubah_produk(warung, produk_id, ProdukUbah(
            harga_jual=1, harga_beli_terakhir=1, stok_minimum=1))
    with pytest.raises(TidakDitemukan):
        nonaktifkan_produk(warung, produk_id)


def test_barang_warung_lain_tidak_bisa_diubah_atau_dihapus(warung, warung_lain):
    p = buat_produk(warung, telur_baru())
    sebelum = baris_produk(warung)
    with pytest.raises(TidakDitemukan):
        ubah_produk(warung_lain, p.id, ProdukUbah(
            harga_jual=1, harga_beli_terakhir=1, stok_minimum=1))
    with pytest.raises(TidakDitemukan):
        nonaktifkan_produk(warung_lain, p.id)
    assert baris_produk(warung) == sebelum


def test_riwayat_penjualan_tetap_ada_setelah_barang_dihapus(warung):
    p = buat_produk(warung, telur_baru())
    with transaksi() as conn:
        transaksi_id = conn.execute(text("""
            INSERT INTO transaksi (warung_id, nomor_struk, metode, total, uang_diterima, kembalian)
            VALUES (:warung_id, :nomor, 'tunai', 30000, 30000, 0) RETURNING id
        """), {"warung_id": warung, "nomor": f"TES-{uuid4()}"}).scalar_one()
        conn.execute(text("""
            INSERT INTO item_transaksi (transaksi_id, produk_id, nama_saat_itu, jumlah,
                                        harga_jual_saat_itu, harga_beli_saat_itu)
            VALUES (:transaksi_id, :produk_id, 'Telur Ayam', 1, 30000, 27000)
        """), {"transaksi_id": transaksi_id, "produk_id": p.id})
    nonaktifkan_produk(warung, p.id)
    with transaksi() as conn:
        assert conn.execute(text("""
            SELECT i.nama_saat_itu, i.harga_jual_saat_itu FROM item_transaksi i
            JOIN produk p ON p.id = i.produk_id WHERE i.transaksi_id = :id
        """), {"id": transaksi_id}).one() == ("Telur Ayam", 30000)

def test_ambil_stok_semua_produk(warung_a):
    from app.db.produk import ambil_stok

    hasil = ambil_stok(warung_a)

    assert len(hasil) == 25


def test_ambil_stok_filter_produk(warung_a):
    from app.db.produk import ambil_stok

    semua = ambil_stok(warung_a)
    produk_id = semua[0].id

    hasil = ambil_stok(warung_a, [produk_id])

    assert len(hasil) == 1
    assert hasil[0].id == produk_id


def test_ambil_stok_filter_kosong(warung_a):
    from app.db.produk import ambil_stok

    assert ambil_stok(warung_a, []) == []


def test_ambil_stok_filter_antarwarung(warung_a, warung_b):
    from app.db.produk import ambil_stok

    produk_id = ambil_stok(warung_a)[0].id

    assert ambil_stok(warung_b, [produk_id]) == []


def test_ambil_stok_id_tidak_valid(warung_a):
    from app.db.produk import ambil_stok

    assert ambil_stok(warung_a, ["id-palsu"]) == []

@pytest.fixture
def produk_s3(warung_a, warung_b):
    from app.db.produk import ambil_stok, buat_produk
    from app.schemas import ProdukBaru

    katalog_id = ambil_stok(warung_a)[0].katalog_id

    return buat_produk(
        warung_b,
        ProdukBaru(
            katalog_id=katalog_id,
            harga_jual=5000,
            harga_beli_terakhir=3000,
            stok=10,
            stok_minimum=2,
        ),
    )


def test_terima_barang_berhasil(warung_b, produk_s3):
    from app.db.produk import terima_barang, ambil_stok

    hasil = terima_barang(
        warung_b,
        produk_s3.id,
        5,
    )

    assert hasil.id == produk_s3.id
    assert hasil.stok == 15
    assert hasil.harga_jual == 5000
    assert hasil.harga_beli_terakhir == 3000

    tersimpan = ambil_stok(
        warung_b,
        [produk_s3.id],
    )[0]

    assert tersimpan.stok == 15


@pytest.mark.parametrize("jumlah", [0, -1])
def test_terima_barang_jumlah_invalid(
    warung_b, produk_s3, jumlah
):
    from app.db.produk import terima_barang, ambil_stok
    from app.errors import ValidasiGagal

    with pytest.raises(
        ValidasiGagal,
        match="Jumlah harus lebih dari 0",
    ):
        terima_barang(
            warung_b,
            produk_s3.id,
            jumlah,
        )

    assert ambil_stok(
        warung_b,
        [produk_s3.id],
    )[0].stok == 10

def test_ubah_harga_jual_berhasil(
    warung_b, produk_s3
):
    from app.db.produk import ubah_harga_jual, ambil_stok

    hasil = ubah_harga_jual(
        warung_b,
        produk_s3.id,
        6000,
    )

    assert hasil.harga_jual == 6000
    assert hasil.harga_beli_terakhir == 3000
    assert hasil.stok == 10
    assert hasil.stok_minimum == 2

    tersimpan = ambil_stok(
        warung_b,
        [produk_s3.id],
    )[0]

    assert tersimpan.harga_jual == 6000


@pytest.mark.parametrize(
    "harga_baru",
    [-1, 2_147_483_648],
)
def test_ubah_harga_jual_invalid(
    warung_b, produk_s3, harga_baru
):
    from app.db.produk import ubah_harga_jual, ambil_stok
    from app.errors import ValidasiGagal

    with pytest.raises(ValidasiGagal):
        ubah_harga_jual(
            warung_b,
            produk_s3.id,
            harga_baru,
        )

    hasil = ambil_stok(
        warung_b,
        [produk_s3.id],
    )[0]

    assert hasil.harga_jual == 5000