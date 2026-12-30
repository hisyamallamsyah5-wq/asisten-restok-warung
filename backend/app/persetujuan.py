"""Gerbang persetujuan tindakan Asisten (Tugas S4).

Pemilik: Syahla.
Lihat docs/kontrak.md dan docs/spec-backend.md.
"""

import json
from uuid import UUID

from sqlalchemy import text

from app.database import transaksi
from app.db.pesanan import tandai_pesanan_dikirim
from app.db.produk import ubah_harga_jual
from app.email import kirim_email_pesanan

from app.errors import (
    TidakDitemukan,
    ValidasiGagal,
    SudahDiputuskan,
)

from app.schemas import (
    AksiTertunda,
    ArgumenKirimPesanan,
    ArgumenUbahHarga,
    ItemPesanan,
)


ANGKA_MAKS = 2_147_483_647


def ambil_aksi(
    warung_id: str,
    aksi_id: str,
) -> AksiTertunda:
    """Penghubung ke fungsi database milik Naira."""

    try:
        from app.db.agen import ambil_aksi as fungsi_asli
        from app.agen.runner import lanjutkan_run as runner_asli

    except ImportError as exc:
        raise RuntimeError(
            "Integrasi Asisten belum siap"
        ) from exc

    if not callable(fungsi_asli) or not callable(runner_asli):
        raise RuntimeError(
            "Integrasi Asisten belum siap"
        )

    return fungsi_asli(warung_id, aksi_id)

def lanjutkan_run(
    warung_id: str,
    run_id: str,
    hasil: dict,
):
    """Penghubung ke runner Asisten milik Naira."""

    from app.agen.runner import lanjutkan_run as fungsi_asli

    return fungsi_asli(
        warung_id,
        run_id,
        hasil,
    )


def _uuid_sah(nilai: str) -> bool:
    """Memeriksa format UUID."""

    try:
        UUID(nilai)

    except (ValueError, TypeError, AttributeError):
        return False

    return True


def _cek_id(
    warung_id: str,
    aksi_id: str,
) -> None:

    if not _uuid_sah(warung_id):
        raise TidakDitemukan("Aksi tidak ditemukan")

    if not _uuid_sah(aksi_id):
        raise TidakDitemukan("Aksi tidak ditemukan")


def _baca_status_terkunci(
    conn,
    warung_id: str,
    aksi_id: str,
) -> str:
    """Mengunci baris aksi selama validasi database."""

    status = conn.execute(
        text("""
            SELECT status
            FROM aksi_tertunda
            WHERE id = :aksi_id
                AND warung_id = :warung_id
            FOR UPDATE
        """),
        {
            "aksi_id": aksi_id,
            "warung_id": warung_id,
        },
    ).scalar_one_or_none()

    if status is None:
        raise TidakDitemukan("Aksi tidak ditemukan")

    if status != "menunggu":
        raise SudahDiputuskan()

    return status


def _validasi_perubahan_jumlah(
    items: list[ItemPesanan],
    jumlah: list[dict] | None,
) -> dict[str, int]:
    """Memastikan perubahan jumlah hanya untuk barang draft."""

    jumlah_baru = {
        item.produk_id: item.jumlah
        for item in items
    }

    if jumlah is None:
        return jumlah_baru

    if not isinstance(jumlah, list):
        raise ValidasiGagal(
            "Daftar perubahan jumlah tidak valid"
        )

    sudah_diubah = set()

    for perubahan in jumlah:

        if not isinstance(perubahan, dict):
            raise ValidasiGagal(
                "Data perubahan jumlah tidak valid"
            )

        produk_id = perubahan.get("produk_id")
        nilai = perubahan.get("jumlah")

        if (
            not isinstance(produk_id, str)
            or produk_id not in jumlah_baru
        ):
            raise ValidasiGagal(
                "Barang tidak ada dalam pesanan"
            )

        if produk_id in sudah_diubah:
            raise ValidasiGagal(
                "Perubahan barang tidak boleh duplikat"
            )

        if (
            type(nilai) is not int
            or nilai <= 0
        ):
            raise ValidasiGagal(
                "Jumlah harus lebih dari 0"
            )

        if nilai > ANGKA_MAKS:
            raise ValidasiGagal(
                "Jumlah barang terlalu besar"
            )

        jumlah_baru[produk_id] = nilai
        sudah_diubah.add(produk_id)

    return jumlah_baru


def _validasi_pesanan(
    conn,
    warung_id: str,
    aksi: AksiTertunda,
    jumlah: list[dict] | None,
) -> ArgumenKirimPesanan:
    """Memvalidasi pesanan dan menghitung ulang total."""

    argumen = ArgumenKirimPesanan.model_validate(
        aksi.argumen
    )

    if not _uuid_sah(argumen.pesanan_id):
        raise TidakDitemukan(
            "Pesanan tidak ditemukan"
        )

    # Mengambil draft asli dari database.
    pesanan = conn.execute(
        text("""
            SELECT
                CAST(penyalur_id AS text) AS penyalur_id,
                items,
                subtotal,
                ongkir,
                total,
                status
            FROM pesanan_penyalur
            WHERE id = :pesanan_id
                AND warung_id = :warung_id
                AND run_id = :run_id
            FOR UPDATE
        """),
        {
            "pesanan_id": argumen.pesanan_id,
            "warung_id": warung_id,
            "run_id": aksi.run_id,
        },
    ).mappings().one_or_none()

    if pesanan is None:
        raise TidakDitemukan(
            "Pesanan tidak ditemukan"
        )

    if pesanan["status"] != "draft":
        raise ValidasiGagal(
            "Pesanan bukan draft"
        )

    if pesanan["penyalur_id"] != argumen.penyalur_id:
        raise ValidasiGagal(
            "Agen pesanan tidak sesuai"
        )

    # Memeriksa kelayakan Agen saat persetujuan.
    agen = conn.execute(
        text("""
            SELECT
                p.nama
            FROM penyalur p

            JOIN wilayah_penyalur wp
                ON wp.penyalur_id = p.id

            JOIN warung w
                ON w.wilayah_id = wp.wilayah_id

            WHERE p.id = :penyalur_id
                AND w.id = :warung_id
                AND p.aktif
                AND p.status = 'terverifikasi'

            FOR SHARE OF p, wp, w
        """),
        {
            "penyalur_id": pesanan["penyalur_id"],
            "warung_id": warung_id,
        },
    ).mappings().one_or_none()

    if agen is None:
        raise ValidasiGagal(
            "Agen sudah tidak layak menerima pesanan"
        )

    items = [
        ItemPesanan.model_validate(item)
        for item in pesanan["items"]
    ]

    if not items:
        raise ValidasiGagal(
            "Daftar pesanan kosong"
        )

    jumlah_baru = _validasi_perubahan_jumlah(
        items,
        jumlah,
    )

    items_baru = [
        item.model_copy(
            update={
                "jumlah": jumlah_baru[item.produk_id]
            }
        )
        for item in items
    ]

    # Harga dan ongkir tetap berasal dari draft.
    subtotal = sum(
        item.jumlah * item.harga_beli
        for item in items_baru
    )

    ongkir = pesanan["ongkir"]

    total = subtotal + ongkir

    if total > ANGKA_MAKS:
        raise ValidasiGagal(
            "Total pesanan terlalu besar"
        )

    if (
        argumen.budget is not None
        and total > argumen.budget
    ):
        raise ValidasiGagal(
            "Total pesanan melebihi budget"
        )

    return ArgumenKirimPesanan(
        pesanan_id=argumen.pesanan_id,
        penyalur_id=pesanan["penyalur_id"],
        nama_penyalur=agen["nama"],
        items=items_baru,
        subtotal=subtotal,
        ongkir=ongkir,
        total=total,
        budget=argumen.budget,
    )


def _validasi_ubah_harga(
    conn,
    warung_id: str,
    aksi: AksiTertunda,
) -> ArgumenUbahHarga:
    """Memastikan perubahan harga masih dapat dilakukan."""

    argumen = ArgumenUbahHarga.model_validate(
        aksi.argumen
    )

    if not _uuid_sah(argumen.produk_id):
        raise TidakDitemukan(
            "Barang tidak ditemukan"
        )

    if (
        argumen.harga_baru < 0
        or argumen.harga_baru > ANGKA_MAKS
    ):
        raise ValidasiGagal(
            "Harga jual tidak valid"
        )

    produk = conn.execute(
        text("""
            SELECT id
            FROM produk
            WHERE id = :produk_id
                AND warung_id = :warung_id
                AND aktif
        """),
        {
            "produk_id": argumen.produk_id,
            "warung_id": warung_id,
        },
    ).scalar_one_or_none()

    if produk is None:
        raise TidakDitemukan(
            "Barang tidak ditemukan"
        )

    return argumen


def _kunci_persetujuan(
    conn,
    warung_id: str,
    aksi_id: str,
    argumen: dict,
) -> None:
    """Mengubah status hanya jika aksi masih menunggu."""

    berubah = conn.execute(
        text("""
            UPDATE aksi_tertunda

            SET status = 'disetujui',
                argumen = CAST(:argumen AS jsonb),
                diputuskan_pada = now()

            WHERE id = :aksi_id
                AND warung_id = :warung_id
                AND status = 'menunggu'
        """),
        {
            "aksi_id": aksi_id,
            "warung_id": warung_id,
            "argumen": json.dumps(
                argumen,
                ensure_ascii=False,
            ),
        },
    ).rowcount

    if berubah != 1:
        raise SudahDiputuskan()


def _simpan_perubahan_pesanan(
    conn,
    warung_id: str,
    run_id: str,
    argumen: ArgumenKirimPesanan,
) -> None:
    """Menyimpan jumlah dan total sebelum email dikirim."""

    berubah = conn.execute(
        text("""
            UPDATE pesanan_penyalur

            SET items = CAST(:items AS jsonb),
                subtotal = :subtotal,
                ongkir = :ongkir,
                total = :total

            WHERE id = :pesanan_id
                AND warung_id = :warung_id
                AND run_id = :run_id
                AND status = 'draft'
        """),
        {
            "pesanan_id": argumen.pesanan_id,
            "warung_id": warung_id,
            "run_id": run_id,
            "items": json.dumps(
                [
                    item.model_dump(mode="json")
                    for item in argumen.items
                ],
                ensure_ascii=False,
            ),
            "subtotal": argumen.subtotal,
            "ongkir": argumen.ongkir,
            "total": argumen.total,
        },
    ).rowcount

    if berubah != 1:
        raise ValidasiGagal(
            "Draft pesanan tidak dapat diperbarui"
        )


def setujui_aksi(
    warung_id: str,
    aksi_id: str,
    jumlah: list[dict] | None = None,
) -> dict:
    """Menyetujui dan menjalankan tindakan Asisten."""

    _cek_id(warung_id, aksi_id)

    aksi = ambil_aksi(
        warung_id,
        aksi_id,
    )

    if aksi.status != "menunggu":
        raise SudahDiputuskan()

    with transaksi() as conn:

        # Mencegah dua permintaan berjalan bersamaan.
        _baca_status_terkunci(
            conn,
            warung_id,
            aksi_id,
        )

        if aksi.tool == "kirim_pesanan":

            argumen = _validasi_pesanan(
                conn,
                warung_id,
                aksi,
                jumlah,
            )

        elif aksi.tool == "ubah_harga_jual":

            if jumlah is not None:
                raise ValidasiGagal(
                    "Perubahan jumlah hanya untuk pesanan"
                )

            argumen = _validasi_ubah_harga(
                conn,
                warung_id,
                aksi,
            )

        else:
            raise ValidasiGagal(
                "Jenis tindakan tidak dikenali"
            )

        # Status baru diubah setelah validasi berhasil.
        _kunci_persetujuan(
            conn,
            warung_id,
            aksi_id,
            argumen.model_dump(mode="json"),
        )

        if isinstance(argumen, ArgumenKirimPesanan):

            _simpan_perubahan_pesanan(
                conn,
                warung_id,
                aksi.run_id,
                argumen,
            )

    # Transaksi dikomit terlebih dahulu.
    # Hanya permintaan pemenang yang boleh
    # menjalankan tindakan berikut.

    if isinstance(argumen, ArgumenKirimPesanan):

        hasil = kirim_email_pesanan(
            warung_id,
            argumen.pesanan_id,
        )

        if hasil.get("terkirim") is not True:
            raise RuntimeError(
                "Pengiriman pesanan gagal"
            )

        tandai_pesanan_dikirim(
            warung_id,
            argumen.pesanan_id,
        )

    else:

        produk = ubah_harga_jual(
            warung_id,
            argumen.produk_id,
            argumen.harga_baru,
        )

        hasil = produk.model_dump(
            mode="json"
        )

    lanjutkan_run(
        warung_id,
        aksi.run_id,
        {
            "tool": aksi.tool,
            "disetujui": True,
            "hasil": hasil,
        },
    )

    return {
        "status": "disetujui"
    }


def tolak_aksi(
    warung_id: str,
    aksi_id: str,
    alasan: str,
) -> dict:
    """Menolak tindakan Asisten dan meneruskan alasannya."""

    _cek_id(warung_id, aksi_id)

    aksi = ambil_aksi(
        warung_id,
        aksi_id,
    )

    if aksi.status != "menunggu":
        raise SudahDiputuskan()

    if not isinstance(alasan, str):
        raise ValidasiGagal(
            "Alasan penolakan tidak valid"
        )

    alasan = alasan.strip()

    if not alasan:
        raise ValidasiGagal(
            "Alasan penolakan tidak boleh kosong"
        )

    with transaksi() as conn:

        berubah = conn.execute(
            text("""
                UPDATE aksi_tertunda

                SET status = 'ditolak',
                    alasan_tolak = :alasan,
                    diputuskan_pada = now()

                WHERE id = :aksi_id
                    AND warung_id = :warung_id
                    AND status = 'menunggu'
            """),
            {
                "aksi_id": aksi_id,
                "warung_id": warung_id,
                "alasan": alasan,
            },
        ).rowcount

        if berubah != 1:
            raise SudahDiputuskan()

    lanjutkan_run(
        warung_id,
        aksi.run_id,
        {
            "tool": aksi.tool,
            "disetujui": False,
            "alasan": alasan,
        },
    )

    return {
        "status": "ditolak"
    }