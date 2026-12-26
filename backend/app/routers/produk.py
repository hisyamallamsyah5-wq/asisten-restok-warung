"""GET /api/produk, POST /api/produk/{id}/terima (Syahla)
POST /api/produk, PUT /api/produk/{id}, DELETE /api/produk/{id} (Isam, Tugas S6a)

Pemilik: Syahla. Lihat Kontrak bersama di dokumen rencana implementasi.
"""

from fastapi import APIRouter, Depends

from app.auth import butuh_warung
from app.db.produk import ambil_stok
from app.schemas import Produk, Sesi


router = APIRouter(prefix="/api")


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
