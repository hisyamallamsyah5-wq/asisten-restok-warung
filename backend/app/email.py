"""Pengiriman email pesanan melalui Resend (Tugas S4).

Pemilik: Syahla. Lihat docs/kontrak.md bagian 7 dan 9.
"""

from html import escape
from uuid import UUID

import resend
from sqlalchemy import text

from app.config import konfigurasi
from app.database import transaksi
from app.errors import TidakDitemukan
from app.format import format_rupiah


def _uuid_sah(nilai: str) -> bool:
    """Memastikan ID memiliki format UUID."""

    try:
        UUID(nilai)
    except (ValueError, TypeError, AttributeError):
        return False

    return True


def _buat_html_pesanan(pesanan: dict) -> str:
    """Membuat isi email pesanan dalam bentuk HTML."""

    baris_barang = []

    for item in pesanan["items"]:
        nama = escape(str(item["nama"]))
        satuan = escape(str(item["satuan"]))

        jumlah = int(item["jumlah"])
        harga = int(item["harga_beli"])

        subtotal = jumlah * harga

        baris_barang.append(
            f"""
            <tr>
                <td>{nama}</td>
                <td>{jumlah} {satuan}</td>
                <td>{format_rupiah(harga)}</td>
                <td>{format_rupiah(subtotal)}</td>
            </tr>
            """
        )

    tabel_barang = "".join(baris_barang)

    nama_agen = escape(pesanan["nama_agen"])
    email_agen = escape(pesanan["email_agen"])
    nama_warung = escape(pesanan["nama_warung"])
    alamat_warung = escape(pesanan["alamat_warung"])

    subtotal = format_rupiah(pesanan["subtotal"])
    ongkir = format_rupiah(pesanan["ongkir"])
    total = format_rupiah(pesanan["total"])

    return f"""
    <html>
        <body style="font-family: Arial, sans-serif;">

            <h2>Pesanan Restok Warung</h2>

            <p>
                Kepada Yth. {nama_agen}
            </p>

            <p>
                Email Agen: {email_agen}
            </p>

            <p>
                Berikut pesanan barang dari warung kami.
            </p>

            <h3>Informasi Warung</h3>

            <p>
                <strong>Nama warung:</strong>
                {nama_warung}
            </p>

            <p>
                <strong>Alamat pengiriman:</strong>
                {alamat_warung}
            </p>

            <h3>Daftar Pesanan</h3>

            <table
                border="1"
                cellpadding="8"
                cellspacing="0"
                style="border-collapse: collapse;"
            >
                <thead>
                    <tr>
                        <th>Barang</th>
                        <th>Jumlah</th>
                        <th>Harga Satuan</th>
                        <th>Subtotal</th>
                    </tr>
                </thead>

                <tbody>
                    {tabel_barang}
                </tbody>
            </table>

            <p>
                <strong>Subtotal:</strong>
                {subtotal}
            </p>

            <p>
                <strong>Ongkos kirim:</strong>
                {ongkir}
            </p>

            <p>
                <strong>Total pesanan:</strong>
                {total}
            </p>

            <p>Terima kasih.</p>

            <hr>

            <p style="color: #666;">
                Email demonstrasi Asisten Restok Warung.
                Pesan ini dikirim ke inbox Agen tiruan,
                bukan ke alamat Agen sebenarnya.
            </p>

        </body>
    </html>
    """


def kirim_email_pesanan(
    warung_id: str,
    pesanan_id: str,
) -> dict:
    """Mengirim pesanan ke inbox Agen tiruan."""

    if not _uuid_sah(warung_id):
        raise TidakDitemukan(
            "Pesanan tidak ditemukan"
        )

    if not _uuid_sah(pesanan_id):
        raise TidakDitemukan(
            "Pesanan tidak ditemukan"
        )

    # Mengambil pesanan berdasarkan ID dan warung pemilik.
    with transaksi() as conn:
        hasil = conn.execute(
            text("""
                SELECT
                    pp.items,
                    pp.subtotal,
                    pp.ongkir,
                    pp.total,
                    p.nama AS nama_agen,
                    p.email AS email_agen,
                    w.nama AS nama_warung,
                    w.alamat AS alamat_warung
                FROM pesanan_penyalur pp
                JOIN penyalur p
                    ON p.id = pp.penyalur_id
                JOIN warung w
                    ON w.id = pp.warung_id
                WHERE pp.id = :pesanan_id
                    AND pp.warung_id = :warung_id
            """),
            {
                "pesanan_id": pesanan_id,
                "warung_id": warung_id,
            },
        ).mappings().one_or_none()

    if hasil is None:
        raise TidakDitemukan(
            "Pesanan tidak ditemukan"
        )

    # Memastikan konfigurasi email tersedia.
    if not all(
        (
            konfigurasi.RESEND_API_KEY.strip(),
            konfigurasi.EMAIL_PENGIRIM.strip(),
            konfigurasi.EMAIL_PENYALUR_TIRUAN.strip(),
        )
    ):
        raise RuntimeError(
            "Konfigurasi email belum lengkap"
        )

    pesanan = dict(hasil)

    isi_email = _buat_html_pesanan(pesanan)

    resend.api_key = konfigurasi.RESEND_API_KEY

    parameter = {
        "from": konfigurasi.EMAIL_PENGIRIM,
        "to": [
            konfigurasi.EMAIL_PENYALUR_TIRUAN
        ],
        "subject": "Pesanan Restok Warung",
        "html": isi_email,
    }

    # Jangan pernah menggunakan email Agen asli
    # sebagai alamat penerima.

    try:
        respons = resend.Emails.send(parameter)

    except Exception:
        raise RuntimeError(
            "Pengiriman email pesanan gagal"
        ) from None

    if not respons or not respons.get("id"):
        raise RuntimeError(
            "Pengiriman email tidak terkonfirmasi"
        )

    return {"terkirim": True}