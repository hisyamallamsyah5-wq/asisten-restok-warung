"""Tes untuk app/db/laporan.py (Tugas S3).

Pemilik: Syahla.
"""

from uuid import uuid4

import pytest
from sqlalchemy import text

from app.database import transaksi
from app.errors import TidakDitemukan, ValidasiGagal


@pytest.fixture
def run_laporan(warung_a, warung_b):
    run_a = str(uuid4())
    run_b = str(uuid4())

    parameter = {
        "run_a": run_a,
        "run_b": run_b,
        "warung_a": warung_a,
        "warung_b": warung_b,
    }

    with transaksi() as conn:
        conn.execute(
            text("""
                INSERT INTO run_agen (
                    id,
                    warung_id,
                    perintah
                )
                VALUES
                    (:run_a, :warung_a, 'Tes laporan A'),
                    (:run_b, :warung_b, 'Tes laporan B')
            """),
            parameter,
        )

    try:
        yield parameter

    finally:
        with transaksi() as conn:
            conn.execute(
                text("""
                    DELETE FROM laporan
                    WHERE run_id IN (:run_a, :run_b)
                """),
                parameter,
            )

            conn.execute(
                text("""
                    DELETE FROM run_agen
                    WHERE id IN (:run_a, :run_b)
                """),
                parameter,
            )


def test_simpan_dan_ambil_laporan(run_laporan):
    from app.db.laporan import (
        simpan_laporan,
        ambil_laporan,
    )

    d = run_laporan

    hasil = simpan_laporan(
        d["warung_b"],
        d["run_b"],
        "2026-12-01",
        "2026-12-07",
        "Ringkasan penjualan mingguan",
    )

    assert set(hasil) == {"id"}

    laporan = ambil_laporan(
        d["warung_b"],
        hasil["id"],
    )

    assert laporan is not None
    assert laporan["id"] == hasil["id"]
    assert laporan["periode_mulai"] == "2026-12-01"
    assert laporan["periode_selesai"] == "2026-12-07"
    assert laporan["isi"] == "Ringkasan penjualan mingguan"
    assert laporan["dibuat_pada"] is not None

    with transaksi() as conn:
        baris = conn.execute(
            text("""
                SELECT warung_id, run_id
                FROM laporan
                WHERE id = :id
            """),
            {"id": hasil["id"]},
        ).mappings().one()

    assert str(baris["warung_id"]) == d["warung_b"]
    assert str(baris["run_id"]) == d["run_b"]


def test_daftar_laporan_terbaru_dulu(run_laporan):
    from app.db.laporan import (
        simpan_laporan,
        daftar_laporan,
    )

    d = run_laporan

    lama = simpan_laporan(
        d["warung_b"],
        d["run_b"],
        "2026-12-01",
        "2026-12-07",
        "Laporan pertama",
    )

    baru = simpan_laporan(
        d["warung_b"],
        d["run_b"],
        "2026-12-08",
        "2026-12-14",
        "Laporan kedua",
    )

    with transaksi() as conn:
        conn.execute(
            text("""
                UPDATE laporan
                SET dibuat_pada = now() - interval '1 day'
                WHERE id = :id
            """),
            {"id": lama["id"]},
        )

    hasil = daftar_laporan(d["warung_b"])

    assert len(hasil) == 2
    assert hasil[0]["id"] == baru["id"]
    assert hasil[1]["id"] == lama["id"]

    assert set(hasil[0]) == {
        "id",
        "periode_mulai",
        "periode_selesai",
        "dibuat_pada",
    }


def test_isolasi_laporan_antarwarung(run_laporan):
    from app.db.laporan import (
        simpan_laporan,
        ambil_laporan,
        daftar_laporan,
    )

    d = run_laporan

    laporan_a = simpan_laporan(
        d["warung_a"],
        d["run_a"],
        "2026-12-01",
        "2026-12-07",
        "Laporan rahasia warung A",
    )

    assert ambil_laporan(
        d["warung_b"],
        laporan_a["id"],
    ) is None

    assert daftar_laporan(d["warung_b"]) == []


@pytest.mark.parametrize(
    "laporan_id",
    [str(uuid4()), "id-tidak-valid"],
)
def test_laporan_tidak_ditemukan(
    warung_b, laporan_id
):
    from app.db.laporan import ambil_laporan

    assert ambil_laporan(
        warung_b,
        laporan_id,
    ) is None


@pytest.mark.parametrize(
    "mulai,selesai",
    [
        ("tanggal-salah", "2026-12-07"),
        ("2026-12-10", "2026-12-01"),
    ],
)
def test_laporan_periode_invalid(
    run_laporan, mulai, selesai
):
    from app.db.laporan import simpan_laporan

    d = run_laporan

    with pytest.raises(ValidasiGagal):
        simpan_laporan(
            d["warung_b"],
            d["run_b"],
            mulai,
            selesai,
            "Isi laporan",
        )


def test_laporan_run_antarwarung(run_laporan):
    from app.db.laporan import simpan_laporan

    d = run_laporan

    with pytest.raises(TidakDitemukan):
        simpan_laporan(
            d["warung_b"],
            d["run_a"],
            "2026-12-01",
            "2026-12-07",
            "Laporan tidak sah",
        )


def test_laporan_isi_kosong(run_laporan):
    from app.db.laporan import simpan_laporan

    d = run_laporan

    with pytest.raises(ValidasiGagal):
        simpan_laporan(
            d["warung_b"],
            d["run_b"],
            "2026-12-01",
            "2026-12-07",
            "   ",
        )