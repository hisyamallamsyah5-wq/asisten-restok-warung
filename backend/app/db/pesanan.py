"""simpan_draft_pesanan, tandai_pesanan_dikirim.

Pemilik: Syahla. Lihat docs/kontrak.md bagian 9.
"""

import json
from uuid import UUID

from sqlalchemy import text

from app.database import transaksi
from app.db.banding import _ambil_penyalur_layak
from app.errors import TidakDitemukan, ValidasiGagal
from app.schemas import (
    ItemDraft,
    ItemPesanan,
    ArgumenKirimPesanan,
)


ANGKA_MAKS = 2_147_483_647


def _validasi_id(nilai: str, pesan: str) -> str:
    """Memastikan ID memiliki format UUID yang benar."""

    try:
        return str(UUID(nilai))
    except (ValueError, TypeError, AttributeError):
        raise TidakDitemukan(pesan) from None


def simpan_draft_pesanan(
    warung_id: str,
    run_id: str,
    penyalur_id: str,
    items: list[ItemDraft],
    budget: int | None,
) -> ArgumenKirimPesanan:
    """Menyimpan rancangan pesanan berdasarkan harga dari database."""

    if not items:
        raise ValidasiGagal(
            "Daftar barang tidak boleh kosong"
        )

    if budget is not None and budget < 0:
        raise ValidasiGagal(
            "Budget tidak boleh negatif"
        )

    warung_id = _validasi_id(
        warung_id,
        "Warung tidak ditemukan",
    )

    run_id = _validasi_id(
        run_id,
        "Run Asisten tidak ditemukan",
    )

    penyalur_id = _validasi_id(
        penyalur_id,
        "Agen tidak ditemukan",
    )

    kebutuhan = {}

    for item in items:
        if item.jumlah <= 0:
            raise ValidasiGagal(
                "Jumlah harus lebih dari 0"
            )

        if item.jumlah > ANGKA_MAKS:
            raise ValidasiGagal(
                "Jumlah barang terlalu besar"
            )

        produk_id = _validasi_id(
            item.produk_id,
            "Barang tidak ditemukan",
        )

        if produk_id in kebutuhan:
            raise ValidasiGagal(
                "Barang pesanan tidak boleh duplikat"
            )

        kebutuhan[produk_id] = item

    with transaksi() as conn:

        # Memastikan run Asisten milik warung yang sama.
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

        # Memastikan seluruh barang milik warung.
        hasil_produk = conn.execute(
            text("""
                SELECT
                    CAST(pr.id AS text) AS produk_id,
                    CAST(pr.katalog_id AS text) AS katalog_id,
                    k.nama,
                    k.satuan
                FROM produk pr
                JOIN katalog_barang k
                    ON k.id = pr.katalog_id
                WHERE pr.warung_id = :warung_id
                    AND pr.id = ANY(
                        CAST(:produk_ids AS uuid[])
                    )
                    AND pr.aktif
                    AND k.aktif
            """),
            {
                "warung_id": warung_id,
                "produk_ids": list(kebutuhan),
            },
        ).mappings().all()

        produk = {
            baris["produk_id"]: dict(baris)
            for baris in hasil_produk
        }

        if len(produk) != len(kebutuhan):
            raise TidakDitemukan(
                "Barang tidak ditemukan"
            )

        katalog_ids = [
            barang["katalog_id"]
            for barang in produk.values()
        ]

        # Menggunakan aturan kelayakan yang sama
        # dengan fungsi perbandingan Agen.
        hasil_agen = _ambil_penyalur_layak(
            conn,
            warung_id,
            katalog_ids,
        )

        agen = [
            baris
            for baris in hasil_agen
            if baris["penyalur_id"] == penyalur_id
        ]

        if not agen:
            raise TidakDitemukan(
                "Agen tidak ditemukan atau tidak layak"
            )

        nama_penyalur = agen[0]["nama_penyalur"]
        ongkir = agen[0]["ongkir"]

        daftar_harga = {
            baris["katalog_id"]: baris
            for baris in agen
            if baris["katalog_id"] is not None
        }

        items_pesanan = []

        for produk_id, item in kebutuhan.items():
            barang = produk[produk_id]

            harga_agen = daftar_harga.get(
                barang["katalog_id"]
            )

            if harga_agen is None:
                raise TidakDitemukan(
                    f"Barang tidak dijual Agen: {barang['nama']}"
                )

            jumlah_pesan = max(
                item.jumlah,
                harga_agen["minimal_order"],
            )

            items_pesanan.append(
                ItemPesanan(
                    produk_id=produk_id,
                    nama=barang["nama"],
                    satuan=barang["satuan"],
                    jumlah=jumlah_pesan,
                    harga_beli=harga_agen["harga"],
                    alasan=item.alasan,
                )
            )

        # Harga dan ongkir dihitung oleh server.
        subtotal = sum(
            item.jumlah * item.harga_beli
            for item in items_pesanan
        )

        total = subtotal + ongkir

        if total > ANGKA_MAKS:
            raise ValidasiGagal(
                "Total pesanan terlalu besar"
            )

        if budget is not None and total > budget:
            raise ValidasiGagal(
                "Total pesanan melebihi budget"
            )

        # Pesanan masih berupa draft.
        pesanan_id = conn.execute(
            text("""
                INSERT INTO pesanan_penyalur (
                    warung_id,
                    run_id,
                    penyalur_id,
                    items,
                    subtotal,
                    ongkir,
                    total,
                    status
                )
                VALUES (
                    :warung_id,
                    :run_id,
                    :penyalur_id,
                    CAST(:items AS jsonb),
                    :subtotal,
                    :ongkir,
                    :total,
                    'draft'
                )
                RETURNING CAST(id AS text)
            """),
            {
                "warung_id": warung_id,
                "run_id": run_id,
                "penyalur_id": penyalur_id,
                "items": json.dumps(
                    [
                        item.model_dump(mode="json")
                        for item in items_pesanan
                    ],
                    ensure_ascii=False,
                ),
                "subtotal": subtotal,
                "ongkir": ongkir,
                "total": total,
            },
        ).scalar_one()

        return ArgumenKirimPesanan(
            pesanan_id=pesanan_id,
            penyalur_id=penyalur_id,
            nama_penyalur=nama_penyalur,
            items=items_pesanan,
            subtotal=subtotal,
            ongkir=ongkir,
            total=total,
            budget=budget,
        )

def tandai_pesanan_dikirim(
    warung_id: str,
    pesanan_id: str,
) -> None:
    """Menandai draft pesanan setelah pengiriman berhasil."""

    warung_id = _validasi_id(
        warung_id,
        "Warung tidak ditemukan",
    )

    pesanan_id = _validasi_id(
        pesanan_id,
        "Pesanan tidak ditemukan",
    )

    parameter = {
        "warung_id": warung_id,
        "pesanan_id": pesanan_id,
    }

    with transaksi() as conn:
        berubah = conn.execute(
            text("""
                UPDATE pesanan_penyalur
                SET status = 'dikirim'
                WHERE id = :pesanan_id
                    AND warung_id = :warung_id
                    AND status = 'draft'
            """),
            parameter,
        ).rowcount

        if berubah == 1:
            return

        status = conn.execute(
            text("""
                SELECT status
                FROM pesanan_penyalur
                WHERE id = :pesanan_id
                    AND warung_id = :warung_id
            """),
            parameter,
        ).scalar_one_or_none()

        if status is None:
            raise TidakDitemukan(
                "Pesanan tidak ditemukan"
            )

        if status == "dikirim":
            return

        raise ValidasiGagal(
            "Status pesanan tidak dapat diubah menjadi dikirim"
        )