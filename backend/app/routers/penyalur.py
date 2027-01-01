"""GET /api/penyalur, POST /api/penyalur/banding (Syahla, untuk pemilik warung)
/api/penyalur/saya, /saya/wilayah, /saya/harga (Isam, untuk Agen)

Pemilik: Syahla, Isam. Lihat docs/kontrak.md bagian 5, 7, dan 9.
"""

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.auth import butuh_pemilik
from app.db.banding import (
    daftar_penyalur_layak,
    bandingkan_penyalur,
)
from app.schemas import (
    Sesi,
    PenyalurRingkas,
    KebutuhanBarang,
    Penawaran,
)


router = APIRouter(prefix="/api")


class DataBanding(BaseModel):
    barang: list[KebutuhanBarang]


@router.get(
    "/penyalur",
    response_model=list[PenyalurRingkas],
)
def daftar_penyalur(
    sesi: Sesi = Depends(butuh_pemilik),
) -> list[PenyalurRingkas]:
    return daftar_penyalur_layak(sesi.warung_id)


@router.post(
    "/penyalur/banding",
    response_model=list[Penawaran],
)
def bandingkan(
    data: DataBanding,
    sesi: Sesi = Depends(butuh_pemilik),
) -> list[Penawaran]:
    return bandingkan_penyalur(
        sesi.warung_id,
        data.barang,
    )