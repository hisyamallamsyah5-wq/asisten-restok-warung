"""Tes tipe bersama berdasarkan docs/kontrak.md.

Pemilik: Syahla.
"""

import pytest
from pydantic import ValidationError

from app import schemas


@pytest.mark.parametrize(
    "peran",
    ["pengelola", "penyalur", "pemilik", "kasir"],
)
def test_sesi_peran_valid(peran):
    sesi = schemas.Sesi(
        email="pengujian@example.com",
        peran=peran,
    )

    assert sesi.peran == peran


def test_sesi_peran_tidak_valid():
    with pytest.raises(ValidationError):
        schemas.Sesi(
            email="pengujian@example.com",
            peran="admin",
        )


def test_sesi_default():
    sesi = schemas.Sesi(
        email="pengujian@example.com",
        peran="pemilik",
    )

    assert sesi.model_dump() == {
        "email": "pengujian@example.com",
        "peran": "pemilik",
        "warung_id": None,
        "nama_warung": None,
        "penyalur_id": None,
        "nama_penyalur": None,
        "demo": False,
    }


def test_wilayah():
    wilayah = schemas.Wilayah(
        id="wilayah-uji",
        nama="Wilayah Pengujian",
    )

    assert wilayah.nama == "Wilayah Pengujian"


def test_katalog_barang():
    barang = schemas.KatalogBarang(
        id="katalog-uji",
        nama="Telur Ayam",
        kategori="Sembako",
        satuan="kg",
        aktif=True,
    )

    assert isinstance(barang, schemas.KatalogIsi)
    assert barang.aktif is True


def test_produk_kasir():
    produk = schemas.Produk(
        id="produk-uji",
        katalog_id="katalog-uji",
        nama="Telur Ayam",
        kategori="Sembako",
        satuan="kg",
        harga_jual=30000,
        harga_beli_terakhir=None,
        stok=20,
        stok_minimum=5,
    )

    assert produk.harga_beli_terakhir is None
    assert produk.harga_jual == 30000


def test_produk_baru():
    produk = schemas.ProdukBaru(
        katalog_id="katalog-uji",
        harga_jual=30000,
        harga_beli_terakhir=25000,
        stok=20,
        stok_minimum=5,
    )

    assert produk.stok == 20


def test_produk_ubah_tanpa_stok():
    assert set(schemas.ProdukUbah.model_fields) == {
        "harga_jual",
        "harga_beli_terakhir",
        "stok_minimum",
    }


def test_item_keranjang():
    item = schemas.ItemKeranjang(
        produk_id="produk-uji",
        jumlah=3,
    )

    assert item.jumlah == 3


def test_pengguna():
    pengguna = schemas.Pengguna(
        id="pengguna-uji",
        email="kasir@example.com",
        peran="kasir",
    )

    assert pengguna.peran == "kasir"