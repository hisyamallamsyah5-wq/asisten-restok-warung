"""Penyimpanan dan pengambilan laporan Asisten (Tugas S3).

Pemilik: Syahla. Lihat docs/kontrak.md bagian 7 dan 9.
"""

from datetime import date, timezone
from uuid import UUID

from sqlalchemy import text

from app.database import transaksi
from app.errors import TidakDitemukan, ValidasiGagal


def _uuid_sah(nilai: str) -> bool:
    """Memastikan ID berbentuk UUID."""

    try:
        UUID(nilai)
    except (ValueError, TypeError, AttributeError):
        return False

    return True


def _format_laporan(baris) -> dict:
    """Mengubah hasil database menjadi format respons API."""

    hasil = dict(baris)

    hasil["id"] = str(hasil["id"])

    hasil["periode_mulai"] = (
        hasil["periode_mulai"].isoformat()
    )

    hasil["periode_selesai"] = (
        hasil["periode_selesai"].isoformat()
    )

    hasil["dibuat_pada"] = (
    hasil["dibuat_pada"]
    .astimezone(timezone.utc)
    .isoformat()
    .replace("+00:00", "Z")
)

    return hasil


def simpan_laporan(
    warung_id: str,
    run_id: str,
    mulai: str,
    selesai: str,
    isi: str,
) -> dict:
    """Menyimpan laporan Asisten milik warung."""

    try:
        periode_mulai = date.fromisoformat(mulai)
        periode_selesai = date.fromisoformat(selesai)

        if (
            periode_mulai.isoformat() != mulai
            or periode_selesai.isoformat() != selesai
        ):
            raise ValueError

    except (ValueError, TypeError):
        raise ValidasiGagal(
            "Format tanggal harus YYYY-MM-DD"
        ) from None

    if periode_mulai > periode_selesai:
        raise ValidasiGagal(
            "Periode mulai tidak boleh melebihi periode selesai"
        )

    if not isi.strip():
        raise ValidasiGagal(
            "Isi laporan tidak boleh kosong"
        )

    if not _uuid_sah(warung_id):
        raise TidakDitemukan(
            "Warung tidak ditemukan"
        )

    if not _uuid_sah(run_id):
        raise TidakDitemukan(
            "Run Asisten tidak ditemukan"
        )

    with transaksi() as conn:

        # Memastikan run Asisten milik warung.
        run = conn.execute(
            text("""
                SELECT id
                FROM run_agen
                WHERE id = :run_id
                    AND warung_id = :warung_id
                FOR KEY SHARE
            """),
            {
                "run_id": run_id,
                "warung_id": warung_id,
            },
        ).scalar_one_or_none()

        if run is None:
            raise TidakDitemukan(
                "Run Asisten tidak ditemukan"
            )

        laporan_id = conn.execute(
            text("""
                INSERT INTO laporan (
                    warung_id,
                    run_id,
                    periode_mulai,
                    periode_selesai,
                    isi
                )
                VALUES (
                    :warung_id,
                    :run_id,
                    :periode_mulai,
                    :periode_selesai,
                    :isi
                )
                RETURNING CAST(id AS text)
            """),
            {
                "warung_id": warung_id,
                "run_id": run_id,
                "periode_mulai": periode_mulai,
                "periode_selesai": periode_selesai,
                "isi": isi,
            },
        ).scalar_one()

    return {"id": laporan_id}


def ambil_laporan(
    warung_id: str,
    laporan_id: str,
) -> dict | None:
    """Mengambil detail laporan berdasarkan ID dan pemilik."""

    if not _uuid_sah(warung_id):
        return None

    if not _uuid_sah(laporan_id):
        return None

    with transaksi() as conn:
        hasil = conn.execute(
            text("""
                SELECT
                    id,
                    periode_mulai,
                    periode_selesai,
                    isi,
                    dibuat_pada
                FROM laporan
                WHERE id = :laporan_id
                    AND warung_id = :warung_id
            """),
            {
                "laporan_id": laporan_id,
                "warung_id": warung_id,
            },
        ).mappings().one_or_none()

    if hasil is None:
        return None

    return _format_laporan(hasil)


def daftar_laporan(
    warung_id: str,
) -> list[dict]:
    """Mengambil daftar laporan warung, terbaru dahulu."""

    if not _uuid_sah(warung_id):
        return []

    with transaksi() as conn:
        hasil = conn.execute(
            text("""
                SELECT
                    id,
                    periode_mulai,
                    periode_selesai,
                    dibuat_pada
                FROM laporan
                WHERE warung_id = :warung_id
                ORDER BY dibuat_pada DESC, id DESC
            """),
            {"warung_id": warung_id},
        ).mappings().all()

    return [
        _format_laporan(baris)
        for baris in hasil
    ]