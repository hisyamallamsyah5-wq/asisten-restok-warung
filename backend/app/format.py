"""format_rupiah dan format_tanggal_wib untuk email dan laporan.

Pemilik: Syahla. Lihat Kontrak bersama di dokumen rencana implementasi.
"""
from datetime import datetime, timedelta, timezone


WIB = timezone(timedelta(hours=7))

NAMA_BULAN = (
    "Jan", "Feb", "Mar", "Apr",
    "Mei", "Jun", "Jul", "Agu",
    "Sep", "Okt", "Nov", "Des",
)


def format_rupiah(nominal: int) -> str:
    """Mengubah nominal integer menjadi format Rupiah."""
    return f"Rp{nominal:,}".replace(",", ".")


def format_tanggal_wib(waktu: str) -> str:
    """Mengubah waktu ISO 8601 menjadi format tanggal WIB."""
    tanggal = datetime.fromisoformat(waktu)
    tanggal_wib = tanggal.astimezone(WIB)

    bulan = NAMA_BULAN[tanggal_wib.month - 1]

    return (
        f"{tanggal_wib.day} {bulan} {tanggal_wib.year}, "
        f"{tanggal_wib:%H.%M}"
    )
