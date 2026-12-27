"""daftar_penyalur_layak dan bandingkan_penyalur: Agen terverifikasi, urut total termurah (Tugas S3).

Pemilik: Syahla. Lihat docs/kontrak.md bagian 5, 7, dan 9.
"""


from uuid import UUID

from sqlalchemy import text
from sqlalchemy.engine import Connection

from app.database import transaksi
from app.errors import ValidasiGagal
from app.schemas import (
    PenyalurRingkas,
    KebutuhanBarang,
    ItemPenawaran,
    Penawaran,
)


ANGKA_MAKS = 2_147_483_647


def _ambil_penyalur_layak(
    conn: Connection,
    warung_id: str,
    katalog_ids: list[str],
) -> list[dict]:
    """Mengambil Agen layak dan harga barang yang diminta."""

    hasil = conn.execute(
        text("""
            SELECT
                CAST(p.id AS text) AS penyalur_id,
                p.nama AS nama_penyalur,
                p.telepon,
                p.email,
                p.alamat,
                wp.ongkir,
                CAST(h.katalog_id AS text) AS katalog_id,
                h.harga,
                h.minimal_order

            FROM warung w

            JOIN wilayah_penyalur wp
              ON wp.wilayah_id = w.wilayah_id

            JOIN penyalur p
              ON p.id = wp.penyalur_id

            LEFT JOIN harga_penyalur h
              ON h.penyalur_id = p.id
              AND h.katalog_id = ANY(
                  CAST(:katalog_ids AS uuid[])
              )

            WHERE w.id = :warung_id
              AND p.status = 'terverifikasi'
              AND p.aktif

            ORDER BY p.id, h.katalog_id
        """),
        {
            "warung_id": warung_id,
            "katalog_ids": katalog_ids,
        },
    ).mappings().all()

    return [dict(baris) for baris in hasil]


def daftar_penyalur_layak(
    warung_id: str,
) -> list[PenyalurRingkas]:
    """Mengambil daftar Agen yang boleh direkomendasikan."""

    with transaksi() as conn:
        hasil = _ambil_penyalur_layak(
            conn,
            warung_id,
            [],
        )

    return [
        PenyalurRingkas(
            id=baris["penyalur_id"],
            nama=baris["nama_penyalur"],
            telepon=baris["telepon"],
            email=baris["email"],
            alamat=baris["alamat"],
            ongkir=baris["ongkir"],
        )
        for baris in hasil
    ]


def _validasi_kebutuhan(
    barang: list[KebutuhanBarang],
) -> dict[str, int]:
    """Memvalidasi kebutuhan dan menggabungkan barang duplikat."""

    if not barang:
        raise ValidasiGagal(
            "Daftar barang tidak boleh kosong"
        )

    kebutuhan: dict[str, int] = {}

    for item in barang:
        if item.jumlah <= 0:
            raise ValidasiGagal(
                "Jumlah harus lebih dari 0"
            )

        try:
            katalog_id = str(UUID(item.katalog_id))
        except ValueError:
            raise ValidasiGagal(
                "Barang katalog tidak valid"
            ) from None

        kebutuhan[katalog_id] = (
            kebutuhan.get(katalog_id, 0)
            + item.jumlah
        )

        if kebutuhan[katalog_id] > ANGKA_MAKS:
            raise ValidasiGagal(
                "Jumlah barang terlalu besar"
            )

    return kebutuhan


def bandingkan_penyalur(
    warung_id: str,
    barang: list[KebutuhanBarang],
) -> list[Penawaran]:
    """Membandingkan kelengkapan dan total biaya antar-Agen."""

    kebutuhan = _validasi_kebutuhan(barang)
    katalog_ids = list(kebutuhan)

    with transaksi() as conn:
        hasil_katalog = conn.execute(
            text("""
                SELECT
                    CAST(id AS text) AS id,
                    nama,
                    satuan
                FROM katalog_barang
                WHERE id = ANY(
                    CAST(:katalog_ids AS uuid[])
                )
                  AND aktif
            """),
            {"katalog_ids": katalog_ids},
        ).mappings().all()

        katalog = {
            baris["id"]: dict(baris)
            for baris in hasil_katalog
        }

        if len(katalog) != len(katalog_ids):
            raise ValidasiGagal(
                "Barang tidak ditemukan di katalog aktif"
            )

        hasil = _ambil_penyalur_layak(
            conn,
            warung_id,
            katalog_ids,
        )

    kelompok = {}

    for baris in hasil:
        penyalur_id = baris["penyalur_id"]

        if penyalur_id not in kelompok:
            kelompok[penyalur_id] = {
                "nama_penyalur": baris["nama_penyalur"],
                "ongkir": baris["ongkir"],
                "harga": {},
            }

        if baris["katalog_id"] is not None:
            kelompok[penyalur_id]["harga"][
                baris["katalog_id"]
            ] = {
                "harga": baris["harga"],
                "minimal_order": baris["minimal_order"],
            }

    penawaran = []

    for penyalur_id, agen in kelompok.items():
        items = []
        tidak_tersedia = []

        for katalog_id, jumlah in kebutuhan.items():
            informasi = katalog[katalog_id]
            harga_agen = agen["harga"].get(katalog_id)

            if harga_agen is None:
                tidak_tersedia.append(
                    informasi["nama"]
                )
                continue

            jumlah_pesan = max(
                jumlah,
                harga_agen["minimal_order"],
            )

            subtotal = (
                harga_agen["harga"]
                * jumlah_pesan
            )

            items.append(
                ItemPenawaran(
                    katalog_id=katalog_id,
                    nama=informasi["nama"],
                    satuan=informasi["satuan"],
                    harga=harga_agen["harga"],
                    minimal_order=harga_agen["minimal_order"],
                    jumlah_pesan=jumlah_pesan,
                    subtotal=subtotal,
                )
            )

        subtotal = sum(item.subtotal for item in items)
        ongkir = agen["ongkir"]

        penawaran.append(
            Penawaran(
                penyalur_id=penyalur_id,
                nama_penyalur=agen["nama_penyalur"],
                items=items,
                tidak_tersedia=tidak_tersedia,
                subtotal=subtotal,
                ongkir=ongkir,
                total=subtotal + ongkir,
            )
        )

    penawaran.sort(
        key=lambda p: (
            -len(p.items),
            p.total,
        )
    )

    return penawaran