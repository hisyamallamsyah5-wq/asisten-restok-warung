"""Tes untuk app/db/banding.py.

Pemilik: Syahla.
"""

from app.schemas import KebutuhanBarang
from scripts.data_seed import buat_data_seed


DATA = buat_data_seed(42)


def katalog_telur() -> str:
    return str(
        next(
            barang["id"]
            for barang in DATA["katalog_barang"]
            if barang["nama"] == "Telur Ayam"
        )
    )


def test_daftar_penyalur_layak(warung_a):
    from app.db.banding import daftar_penyalur_layak

    wilayah_id = DATA["warung"]["wilayah_id"]

    melayani = {
        str(baris["penyalur_id"])
        for baris in DATA["wilayah_penyalur"]
        if baris["wilayah_id"] == wilayah_id
    }

    layak = {
        str(p["id"])
        for p in DATA["penyalur"]
        if p["status"] == "terverifikasi"
        and p["aktif"]
        and str(p["id"]) in melayani
    }

    hasil = daftar_penyalur_layak(warung_a)

    assert len(hasil) == 3
    assert {p.id for p in hasil} == layak


def test_bandingkan_penyalur_telur(warung_a):
    from app.db.banding import bandingkan_penyalur

    hasil = bandingkan_penyalur(
        warung_a,
        [
            KebutuhanBarang(
                katalog_id=katalog_telur(),
                jumlah=30,
            )
        ],
    )

    assert len(hasil) == 3

    total = [p.total for p in hasil]

    assert total == sorted(total)

    for penawaran in hasil:
        assert len(penawaran.items) == 1
        assert penawaran.tidak_tersedia == []
        assert penawaran.total == (
            penawaran.subtotal + penawaran.ongkir
        )

        item = penawaran.items[0]

        assert item.subtotal == (
            item.harga * item.jumlah_pesan
        )


def test_minimal_order_penyalur(warung_a):
    from app.db.banding import bandingkan_penyalur

    hasil = bandingkan_penyalur(
        warung_a,
        [
            KebutuhanBarang(
                katalog_id=katalog_telur(),
                jumlah=1,
            )
        ],
    )

    assert len(hasil) == 3

    items = [
        item
        for penawaran in hasil
        for item in penawaran.items
    ]

    assert len(items) == 3

    assert any(
        item.minimal_order > 1
        for item in items
    )

    for item in items:
        assert item.jumlah_pesan == max(
            1,
            item.minimal_order,
        )

import pytest

from uuid import uuid4
from sqlalchemy import text
from app.database import transaksi
from app.errors import ValidasiGagal


@pytest.fixture
def penyalur_tes(warung_a):
    ids = []

    def buat(
        status="terverifikasi",
        aktif=True,
        satu_wilayah=True,
        harga_barang=None,
    ):
        penyalur_id = str(uuid4())

        with transaksi() as conn:
            wilayah_id = conn.execute(
                text("""
                    SELECT wilayah_id
                    FROM warung
                    WHERE id = :id
                """),
                {"id": warung_a},
            ).scalar_one()

            if not satu_wilayah:
                wilayah_id = conn.execute(
                    text("""
                        SELECT id
                        FROM wilayah
                        WHERE id != :wilayah_id
                        LIMIT 1
                    """),
                    {"wilayah_id": wilayah_id},
                ).scalar_one()

            conn.execute(
                text("""
                    INSERT INTO penyalur (
                        id, nama, telepon, email,
                        nib, alamat, status, aktif
                    )
                    VALUES (
                        :id, :nama, '0800000000', :email,
                        :nib, 'Alamat fiktif', :status, :aktif
                    )
                """),
                {
                    "id": penyalur_id,
                    "nama": f"Agen Tes {penyalur_id}",
                    "email": f"{penyalur_id}@example.com",
                    "nib": uuid4().hex,
                    "status": status,
                    "aktif": aktif,
                },
            )

            conn.execute(
                text("""
                    INSERT INTO wilayah_penyalur (
                        penyalur_id, wilayah_id, ongkir
                    )
                    VALUES (:id, :wilayah_id, 0)
                """),
                {
                    "id": penyalur_id,
                    "wilayah_id": wilayah_id,
                },
            )

            for katalog_id, harga in (
                harga_barang or {}
            ).items():
                conn.execute(
                    text("""
                        INSERT INTO harga_penyalur (
                            penyalur_id, katalog_id,
                            harga, minimal_order
                        )
                        VALUES (
                            :id, :katalog_id,
                            :harga, 1
                        )
                    """),
                    {
                        "id": penyalur_id,
                        "katalog_id": katalog_id,
                        "harga": harga,
                    },
                )

        ids.append(penyalur_id)

        return penyalur_id

    try:
        yield buat

    finally:
        with transaksi() as conn:
            for penyalur_id in ids:
                conn.execute(
                    text("""
                        DELETE FROM harga_penyalur
                        WHERE penyalur_id = :id
                    """),
                    {"id": penyalur_id},
                )

                conn.execute(
                    text("""
                        DELETE FROM wilayah_penyalur
                        WHERE penyalur_id = :id
                    """),
                    {"id": penyalur_id},
                )

                conn.execute(
                    text("""
                        DELETE FROM penyalur
                        WHERE id = :id
                    """),
                    {"id": penyalur_id},
                )

@pytest.mark.parametrize(
    "status, aktif, satu_wilayah",
    [
        ("menunggu", True, True),
        ("ditolak", True, True),
        ("terverifikasi", False, True),
        ("terverifikasi", True, False),
    ],
)
def test_penyalur_tidak_layak(
    warung_a,
    penyalur_tes,
    status,
    aktif,
    satu_wilayah,
):
    from app.db.banding import (
        daftar_penyalur_layak,
        bandingkan_penyalur,
    )

    id_agen = penyalur_tes(
        status=status,
        aktif=aktif,
        satu_wilayah=satu_wilayah,
        harga_barang={katalog_telur(): 1},
    )

    daftar = daftar_penyalur_layak(warung_a)

    assert id_agen not in [
        agen.id for agen in daftar
    ]

    hasil = bandingkan_penyalur(
        warung_a,
        [
            KebutuhanBarang(
                katalog_id=katalog_telur(),
                jumlah=30,
            )
        ],
    )

    assert id_agen not in [
        p.penyalur_id for p in hasil
    ]

def test_bandingkan_kelengkapan(
    warung_a, penyalur_tes
):
    from app.db.banding import bandingkan_penyalur

    telur = katalog_telur()

    barang_lain = next(
        barang
        for barang in DATA["katalog_barang"]
        if str(barang["id"]) != telur
    )

    id_lain = str(barang_lain["id"])

    agen_lengkap = penyalur_tes(
        harga_barang={
            telur: 50000,
            id_lain: 50000,
        },
    )

    agen_tidak_lengkap = penyalur_tes(
        harga_barang={
            telur: 1000,
        },
    )

    hasil = bandingkan_penyalur(
        warung_a,
        [
            KebutuhanBarang(
                katalog_id=telur,
                jumlah=2,
            ),
            KebutuhanBarang(
                katalog_id=id_lain,
                jumlah=2,
            ),
        ],
    )

    ids = [p.penyalur_id for p in hasil]

    lengkap = hasil[ids.index(agen_lengkap)]
    tidak_lengkap = hasil[
        ids.index(agen_tidak_lengkap)
    ]

    assert lengkap.total > tidak_lengkap.total

    assert ids.index(agen_lengkap) < ids.index(
        agen_tidak_lengkap
    )

    assert lengkap.tidak_tersedia == []

    assert tidak_lengkap.tidak_tersedia == [
        barang_lain["nama"]
    ]
@pytest.mark.parametrize(
    "barang",
    [
        [],
        [
            KebutuhanBarang(
                katalog_id=katalog_telur(),
                jumlah=0,
            )
        ],
        [
            KebutuhanBarang(
                katalog_id=katalog_telur(),
                jumlah=-1,
            )
        ],
    ],
)
def test_bandingkan_input_invalid(
    warung_a, barang
):
    from app.db.banding import bandingkan_penyalur

    with pytest.raises(ValidasiGagal):
        bandingkan_penyalur(
            warung_a,
            barang,
        )
