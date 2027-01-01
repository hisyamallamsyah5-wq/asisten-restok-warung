"""Tes untuk app/db/pesanan.py (Tugas S3).

Pemilik: Syahla.
"""

from uuid import uuid4

import pytest
from sqlalchemy import text

from app.database import transaksi
from app.errors import TidakDitemukan, ValidasiGagal
from app.schemas import ItemDraft


@pytest.fixture
def draft_tes(warung_a, warung_b):
    """Menyiapkan run Asisten dan data barang untuk tes."""

    run_a = str(uuid4())
    run_b = str(uuid4())

    with transaksi() as conn:
        barang = conn.execute(
            text("""
                SELECT
                    CAST(pr.id AS text) AS produk_id,
                    k.nama,
                    k.satuan,
                    CAST(p.id AS text) AS penyalur_id,
                    p.nama AS nama_penyalur,
                    h.harga,
                    h.minimal_order,
                    wp.ongkir
                FROM produk pr
                JOIN katalog_barang k
                    ON k.id = pr.katalog_id
                JOIN warung w
                    ON w.id = pr.warung_id
                JOIN wilayah_penyalur wp
                    ON wp.wilayah_id = w.wilayah_id
                JOIN penyalur p
                    ON p.id = wp.penyalur_id
                JOIN harga_penyalur h
                    ON h.penyalur_id = p.id
                    AND h.katalog_id = k.id
                WHERE pr.warung_id = :warung_id
                    AND pr.aktif
                    AND k.aktif
                    AND p.aktif
                    AND p.status = 'terverifikasi'
                ORDER BY h.minimal_order DESC, pr.id, p.id
                LIMIT 1
            """),
            {"warung_id": warung_a},
        ).mappings().one()

        agen_tidak_layak = conn.execute(
            text("""
                SELECT CAST(p.id AS text)
                FROM penyalur p
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM wilayah_penyalur wp
                    JOIN warung w
                        ON w.wilayah_id = wp.wilayah_id
                    WHERE w.id = :warung_id
                        AND wp.penyalur_id = p.id
                        AND p.aktif
                        AND p.status = 'terverifikasi'
                )
                LIMIT 1
            """),
            {"warung_id": warung_a},
        ).scalar_one()

        conn.execute(
            text("""
                INSERT INTO run_agen (
                    id, warung_id, perintah
                )
                VALUES
                    (:run_a, :warung_a, 'Tes draft'),
                    (:run_b, :warung_b, 'Tes isolasi')
            """),
            {
                "run_a": run_a,
                "run_b": run_b,
                "warung_a": warung_a,
                "warung_b": warung_b,
            },
        )

    try:
        yield {
            **dict(barang),
            "warung_a": warung_a,
            "warung_b": warung_b,
            "run_a": run_a,
            "run_b": run_b,
            "agen_tidak_layak": agen_tidak_layak,
        }

    finally:
        with transaksi() as conn:
            conn.execute(
                text("""
                    DELETE FROM pesanan_penyalur
                    WHERE run_id IN (:run_a, :run_b)
                """),
                {
                    "run_a": run_a,
                    "run_b": run_b,
                },
            )

            conn.execute(
                text("""
                    DELETE FROM run_agen
                    WHERE id IN (:run_a, :run_b)
                """),
                {
                    "run_a": run_a,
                    "run_b": run_b,
                },
            )


def buat_item(data, jumlah=None):
    return ItemDraft(
        produk_id=data["produk_id"],
        jumlah=(
            data["minimal_order"]
            if jumlah is None
            else jumlah
        ),
        alasan="Stok perlu ditambah",
    )


def jumlah_pesanan(run_id):
    with transaksi() as conn:
        return conn.execute(
            text("""
                SELECT COUNT(*)
                FROM pesanan_penyalur
                WHERE run_id = :run_id
            """),
            {"run_id": run_id},
        ).scalar_one()


def test_simpan_draft_berhasil(draft_tes):
    from app.db.pesanan import simpan_draft_pesanan

    d = draft_tes

    hasil = simpan_draft_pesanan(
        d["warung_a"],
        d["run_a"],
        d["penyalur_id"],
        [buat_item(d)],
        None,
    )

    subtotal = d["harga"] * d["minimal_order"]

    assert hasil.penyalur_id == d["penyalur_id"]
    assert hasil.nama_penyalur == d["nama_penyalur"]

    assert hasil.items[0].nama == d["nama"]
    assert hasil.items[0].satuan == d["satuan"]
    assert hasil.items[0].harga_beli == d["harga"]

    assert hasil.subtotal == subtotal
    assert hasil.ongkir == d["ongkir"]
    assert hasil.total == subtotal + d["ongkir"]

    with transaksi() as conn:
        pesanan = conn.execute(
            text("""
                SELECT *
                FROM pesanan_penyalur
                WHERE id = :id
            """),
            {"id": hasil.pesanan_id},
        ).mappings().one()

    assert pesanan["status"] == "draft"
    assert str(pesanan["warung_id"]) == d["warung_a"]
    assert str(pesanan["run_id"]) == d["run_a"]
    assert pesanan["total"] == hasil.total
    assert pesanan["items"] == [
        item.model_dump(mode="json")
        for item in hasil.items
    ]


def test_draft_melebihi_budget(draft_tes):
    from app.db.pesanan import simpan_draft_pesanan

    d = draft_tes

    total = (
        d["harga"] * d["minimal_order"]
        + d["ongkir"]
    )

    with pytest.raises(ValidasiGagal):
        simpan_draft_pesanan(
            d["warung_a"],
            d["run_a"],
            d["penyalur_id"],
            [buat_item(d)],
            total - 1,
        )

    assert jumlah_pesanan(d["run_a"]) == 0


def test_draft_agen_tidak_layak(draft_tes):
    from app.db.pesanan import simpan_draft_pesanan

    d = draft_tes

    with pytest.raises(TidakDitemukan):
        simpan_draft_pesanan(
            d["warung_a"],
            d["run_a"],
            d["agen_tidak_layak"],
            [buat_item(d)],
            None,
        )

    assert jumlah_pesanan(d["run_a"]) == 0


@pytest.mark.parametrize("jumlah", [0, -1])
def test_draft_jumlah_invalid(draft_tes, jumlah):
    from app.db.pesanan import simpan_draft_pesanan

    d = draft_tes

    with pytest.raises(ValidasiGagal):
        simpan_draft_pesanan(
            d["warung_a"],
            d["run_a"],
            d["penyalur_id"],
            [buat_item(d, jumlah)],
            None,
        )

    assert jumlah_pesanan(d["run_a"]) == 0


def test_draft_items_kosong(draft_tes):
    from app.db.pesanan import simpan_draft_pesanan

    d = draft_tes

    with pytest.raises(ValidasiGagal):
        simpan_draft_pesanan(
            d["warung_a"],
            d["run_a"],
            d["penyalur_id"],
            [],
            None,
        )

    assert jumlah_pesanan(d["run_a"]) == 0


def test_draft_run_antarwarung(draft_tes):
    from app.db.pesanan import simpan_draft_pesanan

    d = draft_tes

    with pytest.raises(TidakDitemukan):
        simpan_draft_pesanan(
            d["warung_a"],
            d["run_b"],
            d["penyalur_id"],
            [buat_item(d)],
            None,
        )

    assert jumlah_pesanan(d["run_b"]) == 0


def test_draft_produk_antarwarung(draft_tes):
    from app.db.pesanan import simpan_draft_pesanan

    d = draft_tes

    with pytest.raises(TidakDitemukan):
        simpan_draft_pesanan(
            d["warung_b"],
            d["run_b"],
            d["penyalur_id"],
            [buat_item(d)],
            None,
        )

    assert jumlah_pesanan(d["run_b"]) == 0

def test_draft_minimal_order(draft_tes):
    from app.db.pesanan import simpan_draft_pesanan

    d = draft_tes

    assert d["minimal_order"] > 1

    hasil = simpan_draft_pesanan(
        d["warung_a"],
        d["run_a"],
        d["penyalur_id"],
        [buat_item(d, jumlah=1)],
        None,
    )

    assert hasil.items[0].jumlah == d["minimal_order"]

    assert hasil.subtotal == (
        d["harga"] * d["minimal_order"]
    )

    assert hasil.total == (
        hasil.subtotal + d["ongkir"]
    )


def test_draft_budget_pas(draft_tes):
    from app.db.pesanan import simpan_draft_pesanan

    d = draft_tes

    budget = (
        d["harga"] * d["minimal_order"]
        + d["ongkir"]
    )

    hasil = simpan_draft_pesanan(
        d["warung_a"],
        d["run_a"],
        d["penyalur_id"],
        [buat_item(d)],
        budget,
    )

    assert hasil.total == budget
    assert hasil.budget == budget


def test_draft_produk_duplikat(draft_tes):
    from app.db.pesanan import simpan_draft_pesanan

    d = draft_tes

    with pytest.raises(ValidasiGagal):
        simpan_draft_pesanan(
            d["warung_a"],
            d["run_a"],
            d["penyalur_id"],
            [
                buat_item(d),
                buat_item(d),
            ],
            None,
        )

    assert jumlah_pesanan(d["run_a"]) == 0


def test_draft_produk_tidak_ditemukan(draft_tes):
    from app.db.pesanan import simpan_draft_pesanan

    d = draft_tes

    with pytest.raises(TidakDitemukan):
        simpan_draft_pesanan(
            d["warung_a"],
            d["run_a"],
            d["penyalur_id"],
            [
                ItemDraft(
                    produk_id=str(uuid4()),
                    jumlah=10,
                    alasan="Tes barang tidak ditemukan",
                )
            ],
            None,
        )

    assert jumlah_pesanan(d["run_a"]) == 0

@pytest.fixture
def pesanan_draft(draft_tes):
    from app.db.pesanan import simpan_draft_pesanan

    d = draft_tes

    return simpan_draft_pesanan(
        d["warung_a"],
        d["run_a"],
        d["penyalur_id"],
        [buat_item(d)],
        None,
    )


def baca_status_pesanan(pesanan_id):
    with transaksi() as conn:
        return conn.execute(
            text("""
                SELECT status
                FROM pesanan_penyalur
                WHERE id = :id
            """),
            {"id": pesanan_id},
        ).scalar_one()


def test_tandai_pesanan_dikirim(
    draft_tes, pesanan_draft
):
    from app.db.pesanan import tandai_pesanan_dikirim

    pesanan_id = pesanan_draft.pesanan_id

    assert baca_status_pesanan(pesanan_id) == "draft"

    tandai_pesanan_dikirim(
        draft_tes["warung_a"],
        pesanan_id,
    )

    assert baca_status_pesanan(pesanan_id) == "dikirim"


def test_tandai_pesanan_antarwarung(
    draft_tes, pesanan_draft
):
    from app.db.pesanan import tandai_pesanan_dikirim

    pesanan_id = pesanan_draft.pesanan_id

    with pytest.raises(TidakDitemukan):
        tandai_pesanan_dikirim(
            draft_tes["warung_b"],
            pesanan_id,
        )

    assert baca_status_pesanan(pesanan_id) == "draft"


def test_tandai_pesanan_dua_kali(
    draft_tes, pesanan_draft
):
    from app.db.pesanan import tandai_pesanan_dikirim

    pesanan_id = pesanan_draft.pesanan_id

    for _ in range(2):
        tandai_pesanan_dikirim(
            draft_tes["warung_a"],
            pesanan_id,
        )

    assert baca_status_pesanan(pesanan_id) == "dikirim"


@pytest.mark.parametrize(
    "status",
    ["diterima", "ditolak"],
)
def test_tandai_pesanan_status_invalid(
    draft_tes, pesanan_draft, status
):
    from app.db.pesanan import tandai_pesanan_dikirim

    pesanan_id = pesanan_draft.pesanan_id

    with transaksi() as conn:
        conn.execute(
            text("""
                UPDATE pesanan_penyalur
                SET status = :status
                WHERE id = :id
            """),
            {
                "status": status,
                "id": pesanan_id,
            },
        )

    with pytest.raises(ValidasiGagal):
        tandai_pesanan_dikirim(
            draft_tes["warung_a"],
            pesanan_id,
        )

    assert baca_status_pesanan(pesanan_id) == status