"""POST /api/transaksi, GET /api/struk/{nomor}

Pemilik: Syahla. Lihat Kontrak bersama di dokumen rencana implementasi.
"""

from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.auth import butuh_warung
from app.db.transaksi import (
    buat_transaksi,
    ambil_struk,
)
from app.errors import TidakDitemukan
from app.schemas import ItemKeranjang, Sesi


router = APIRouter(prefix="/api")


class DataTransaksi(BaseModel):
    items: list[ItemKeranjang]
    metode: Literal["tunai", "non_tunai"]
    uang_diterima: int


@router.post("/transaksi")
def transaksi_baru(
    data: DataTransaksi,
    sesi: Sesi = Depends(butuh_warung),
) -> dict:
    return buat_transaksi(
        warung_id=sesi.warung_id,
        items=data.items,
        metode=data.metode,
        uang_diterima=data.uang_diterima,
    )


@router.get("/struk/{nomor}")
def detail_struk(nomor: str) -> dict:
    struk = ambil_struk(nomor)

    if struk is None:
        raise TidakDitemukan(
            "Struk tidak ditemukan"
        )

    return struk
