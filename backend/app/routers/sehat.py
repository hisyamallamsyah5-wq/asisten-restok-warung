"""GET /api/sehat: cek backend hidup.

Pemilik: Syahla.
"""
from fastapi import APIRouter

router = APIRouter()


@router.get("/api/sehat")
def sehat() -> dict:
    return {"ok": True}
