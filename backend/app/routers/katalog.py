
"""GET /api/wilayah (Syahla)
GET /api/katalog, POST /api/katalog, PUT /api/katalog/{id} (Isam)

Pemilik: Syahla, Isam.
Lihat docs/kontrak.md bagian 5, 7, dan 9.
"""

from fastapi import APIRouter, Depends, HTTPException

from app.auth import butuh_login
from app.db.katalog import daftar_katalog, daftar_wilayah
from app.schemas import KatalogBarang, Sesi, Wilayah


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


@router.get(
    "/katalog",
    response_model=list[KatalogBarang],
)
def ambil_katalog(
    sesi: Sesi = Depends(butuh_login),
) -> list[KatalogBarang]:
    """Barang katalog yang aktif. Pengelola juga melihat yang nonaktif."""

    if sesi.peran == "kasir":
        raise HTTPException(
            status_code=403,
            detail="Khusus pemilik",
        )

    return daftar_katalog(termasuk_nonaktif=sesi.peran == "pengelola")
