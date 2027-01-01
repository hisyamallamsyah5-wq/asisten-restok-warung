"""POST /api/demo/reset (hanya warung demo, Agen demo, dan katalog seed)

Pemilik: Syahla. Lihat Kontrak bersama di dokumen rencana implementasi.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text

from app.auth import butuh_pemilik
from app.database import transaksi
from app.schemas import Sesi
from scripts.data_seed import buat_data_seed
from scripts.seed import isi_ulang_demo


router = APIRouter(prefix="/api")


@router.post("/demo/reset")
def reset_demo(
    sesi: Sesi = Depends(butuh_pemilik),
) -> dict[str, bool]:
    """Mengembalikan data demo ke kondisi awal."""

    data = buat_data_seed(42)
    warung_demo_id = str(data["warung"]["id"])

    # Pastikan warung adalah warung demo dari seed.
    if sesi.warung_id != warung_demo_id:
        raise HTTPException(
            status_code=403,
            detail="Khusus warung demo",
        )

    with transaksi() as conn:
        # Verifikasi status demo langsung dari database.
        demo = conn.execute(
            text("""
                SELECT demo
                FROM warung
                WHERE id = :warung_id
                FOR UPDATE
            """),
            {"warung_id": sesi.warung_id},
        ).scalar_one_or_none()

        if demo is not True:
            raise HTTPException(
                status_code=403,
                detail="Khusus warung demo",
            )

        # Reset seluruh data demo dalam satu transaksi.
        isi_ulang_demo(conn, data)

    return {"ok": True}