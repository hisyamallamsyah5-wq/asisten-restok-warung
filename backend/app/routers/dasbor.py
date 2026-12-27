"""GET /api/dasbor.

Pemilik: Syahla. Lihat docs/kontrak.md bagian 7.
"""

from fastapi import APIRouter, Depends

from app.auth import butuh_pemilik
from app.db.dasbor import ambil_dasbor
from app.schemas import Sesi


router = APIRouter(prefix="/api")


@router.get("/dasbor")
def dasbor(
    sesi: Sesi = Depends(butuh_pemilik),
) -> dict:
    """Menampilkan ringkasan kegiatan warung."""

    return ambil_dasbor(sesi.warung_id)