
"""GET /api/wilayah (Syahla)
GET /api/katalog, POST /api/katalog, PUT /api/katalog/{id} (Isam)

Pemilik: Syahla, Isam.
Lihat docs/kontrak.md bagian 5, 7, dan 9.
"""

from fastapi import APIRouter

from app.db.katalog import daftar_wilayah
from app.schemas import Wilayah


router = APIRouter(
    prefix="/api",
    tags=["Katalog"],
)


@router.get(
    "/wilayah",
    response_model=list[Wilayah],
)
def ambil_wilayah() -> list[Wilayah]:
    """Mengambil daftar wilayah untuk pendaftaran warung."""

    return daftar_wilayah()
