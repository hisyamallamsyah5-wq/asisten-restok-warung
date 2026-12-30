"""POST /api/aksi/{id}/setujui, POST /api/aksi/{id}/tolak

Pemilik: Syahla. Lihat Kontrak bersama di dokumen rencana implementasi.
"""

from fastapi import APIRouter, Depends
from pydantic import BaseModel, StrictInt

from app.auth import butuh_pemilik
from app.persetujuan import setujui_aksi, tolak_aksi
from app.schemas import Sesi


router = APIRouter(prefix="/api")


class DataJumlah(BaseModel):
    produk_id: str
    jumlah: StrictInt


class DataSetujui(BaseModel):
    jumlah: list[DataJumlah] | None = None


class DataTolak(BaseModel):
    alasan: str


@router.post("/aksi/{id}/setujui")
def setujui(
    id: str,
    data: DataSetujui | None = None,
    sesi: Sesi = Depends(butuh_pemilik),
) -> dict:
    jumlah = None

    if data is not None and data.jumlah is not None:
        jumlah = [
            item.model_dump()
            for item in data.jumlah
        ]

    return setujui_aksi(
        sesi.warung_id,
        id,
        jumlah,
    )


@router.post("/aksi/{id}/tolak")
def tolak(
    id: str,
    data: DataTolak,
    sesi: Sesi = Depends(butuh_pemilik),
) -> dict:
    return tolak_aksi(
        sesi.warung_id,
        id,
        data.alasan,
    )