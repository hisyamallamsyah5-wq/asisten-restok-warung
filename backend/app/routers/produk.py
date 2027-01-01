"""GET /api/produk, POST /api/produk/{id}/terima (Syahla)
POST /api/produk, PUT /api/produk/{id}, DELETE /api/produk/{id}
(Isam, Tugas S6a)

Pemilik: Syahla. Lihat kontrak bersama.
"""

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.auth import butuh_pemilik, butuh_warung

from app.db.produk import (
    ambil_stok,
    buat_produk,
    nonaktifkan_produk,
    ubah_produk,
    terima_barang,
)

from app.schemas import (
    Produk,
    ProdukBaru,
    ProdukUbah,
    Sesi,
)

router = APIRouter(prefix="/api")

class DataTerimaBarang(BaseModel):
    jumlah: int

@router.get("/produk", response_model=list[Produk])
def daftar_produk(
    sesi: Sesi = Depends(butuh_warung),
) -> list[Produk]:
    produk = ambil_stok(sesi.warung_id)

    if sesi.peran == "kasir":
        return [
            barang.model_copy(
                update={"harga_beli_terakhir": None}
            )
            for barang in produk
        ]

    return produk

@router.post("/produk", response_model=Produk, status_code=201)
def tambah_produk(
    data: ProdukBaru,
    sesi: Sesi = Depends(butuh_pemilik),
) -> Produk:
    """Tambah barang dari katalog ke warung."""

    return buat_produk(sesi.warung_id, data)

@router.put("/produk/{produk_id}", response_model=Produk)
def simpan_perubahan_produk(
    produk_id: str,
    data: ProdukUbah,
    sesi: Sesi = Depends(butuh_pemilik),
) -> Produk:
    """Ubah harga dan stok minimum. Stok tidak ikut berubah."""

    return ubah_produk(
        sesi.warung_id,
        produk_id,
        data,
    )

@router.delete("/produk/{produk_id}")
def hapus_produk(
    produk_id: str,
    sesi: Sesi = Depends(butuh_pemilik),
) -> dict[str, bool]:
    """Sembunyikan barang. Riwayat lama tetap ada."""

    nonaktifkan_produk(
        sesi.warung_id,
        produk_id,
    )

    return {"ok": True}

@router.post("/produk/{id}/terima", response_model=Produk)
def terima_produk(
    id: str,
    data: DataTerimaBarang,
    sesi: Sesi = Depends(butuh_pemilik),
) -> Produk:
    """Menambah stok barang yang diterima pemilik."""

    return terima_barang(
        sesi.warung_id,
        id,
        data.jumlah,
    )