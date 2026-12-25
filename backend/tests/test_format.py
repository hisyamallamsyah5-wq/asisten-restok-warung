"""Tes untuk app/format.py.

Pemilik: Syahla. Lihat Kontrak bersama di dokumen rencana implementasi.
"""
from app import format as format_app


def test_format_rupiah():
    assert format_app.format_rupiah(1850000) == "Rp1.850.000"


def test_format_rupiah_nol():
    assert format_app.format_rupiah(0) == "Rp0"


def test_format_tanggal_wib():
    assert (
        format_app.format_tanggal_wib("2026-12-31T17:30:00Z")
        == "1 Jan 2027, 00.30"
    )
