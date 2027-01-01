"""GET /api/laporan, GET /api/laporan/{id}.

Pemilik: Syahla. Lihat docs/kontrak.md bagian 7.
"""

from fastapi import APIRouter, Depends

from app.auth import butuh_pemilik
from app.db.laporan import (
    daftar_laporan,
    ambil_laporan,
)
from app.errors import TidakDitemukan
from app.schemas import Sesi


router = APIRouter(prefix="/api")


@router.get("/laporan")
def daftar(
    sesi: Sesi = Depends(butuh_pemilik),
) -> list[dict]:
    return daftar_laporan(sesi.warung_id)


@router.get("/laporan/{laporan_id}")
def detail(
    laporan_id: str,
    sesi: Sesi = Depends(butuh_pemilik),
) -> dict:
    hasil = ambil_laporan(
        sesi.warung_id,
        laporan_id,
    )

    if hasil is None:
        raise TidakDitemukan(
            "Laporan tidak ditemukan"
        )

    return hasil