"""Tes pengiriman email pesanan (Tugas S4).

Pemilik: Syahla.
Seluruh pengiriman Resend menggunakan mock.
"""

import json
from html import escape
from types import SimpleNamespace
from unittest.mock import Mock
from uuid import uuid4

import pytest
import resend
from sqlalchemy import text

from app.database import transaksi
from app.errors import TidakDitemukan
from app.format import format_rupiah


@pytest.fixture
def email_mock(monkeypatch):
    """Memastikan tidak ada email sungguhan yang dikirim."""

    from app import email as modul_email

    konfigurasi_tes = SimpleNamespace(
        RESEND_API_KEY="re_kunci_tes",
        EMAIL_PENGIRIM="pengirim@example.com",
        EMAIL_PENYALUR_TIRUAN="inbox-tes@example.com",
    )

    pengiriman = Mock(
        return_value={"id": "email-tes-123"}
    )

    monkeypatch.setattr(
        modul_email,
        "konfigurasi",
        konfigurasi_tes,
        raising=False,
    )

    monkeypatch.setattr(
        resend,
        "api_key",
        "re_kunci_tes",
        raising=False,
    )

    monkeypatch.setattr(
        resend.Emails,
        "send",
        pengiriman,
    )

    return konfigurasi_tes, pengiriman


@pytest.fixture
def data_email(warung_b):
    """Membuat pesanan sementara di database tes."""

    run_id = str(uuid4())

    items = [
        {
            "produk_id": str(uuid4()),
            "nama": "Teh <Spesial>",
            "satuan": "botol",
            "jumlah": 10,
            "harga_beli": 5000,
            "alasan": "Stok menipis",
        },
        {
            "produk_id": str(uuid4()),
            "nama": "Gula Pasir",
            "satuan": "kg",
            "jumlah": 5,
            "harga_beli": 15000,
            "alasan": "Restok mingguan",
        },
    ]

    subtotal = 125000
    ongkir = 10000
    total = subtotal + ongkir

    with transaksi() as conn:

        warung = conn.execute(
            text("""
                SELECT nama, alamat
                FROM warung
                WHERE id = :id
            """),
            {"id": warung_b},
        ).mappings().one()

        agen = conn.execute(
            text("""
                SELECT id, nama, email
                FROM penyalur
                WHERE aktif
                    AND status = 'terverifikasi'
                ORDER BY id
                LIMIT 1
            """)
        ).mappings().one()

        conn.execute(
            text("""
                INSERT INTO run_agen (
                    id, warung_id, perintah
                )
                VALUES (
                    :id, :warung_id, 'Tes email'
                )
            """),
            {
                "id": run_id,
                "warung_id": warung_b,
            },
        )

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
                "warung_id": warung_b,
                "run_id": run_id,
                "penyalur_id": agen["id"],
                "items": json.dumps(items),
                "subtotal": subtotal,
                "ongkir": ongkir,
                "total": total,
            },
        ).scalar_one()

    try:
        yield {
            "warung_id": warung_b,
            "pesanan_id": pesanan_id,
            "nama_warung": warung["nama"],
            "alamat_warung": warung["alamat"],
            "nama_agen": agen["nama"],
            "email_agen": agen["email"],
            "subtotal": subtotal,
            "ongkir": ongkir,
            "total": total,
        }

    finally:
        with transaksi() as conn:
            conn.execute(
                text("""
                    DELETE FROM pesanan_penyalur
                    WHERE id = :id
                """),
                {"id": pesanan_id},
            )

            conn.execute(
                text("""
                    DELETE FROM run_agen
                    WHERE id = :id
                """),
                {"id": run_id},
            )


def test_kirim_email_pesanan(
    data_email, email_mock
):
    from app.email import kirim_email_pesanan

    d = data_email
    konfigurasi, pengiriman = email_mock

    hasil = kirim_email_pesanan(
        d["warung_id"],
        d["pesanan_id"],
    )

    assert hasil == {"terkirim": True}

    pengiriman.assert_called_once()

    payload = pengiriman.call_args.args[0]

    assert payload["from"] == konfigurasi.EMAIL_PENGIRIM

    assert payload["to"] == [
        konfigurasi.EMAIL_PENYALUR_TIRUAN
    ]

    assert d["email_agen"] not in payload["to"]

    isi = payload["html"]

    assert escape(d["nama_agen"]) in isi
    assert escape(d["email_agen"]) in isi
    assert escape(d["nama_warung"]) in isi
    assert escape(d["alamat_warung"]) in isi

    assert "Teh &lt;Spesial&gt;" in isi
    assert "Teh <Spesial>" not in isi
    assert "Gula Pasir" in isi

    assert format_rupiah(5000) in isi
    assert format_rupiah(15000) in isi
    assert format_rupiah(50000) in isi
    assert format_rupiah(75000) in isi

    assert format_rupiah(d["subtotal"]) in isi
    assert format_rupiah(d["ongkir"]) in isi
    assert format_rupiah(d["total"]) in isi


def test_email_pesanan_antarwarung(
    warung_a, data_email, email_mock
):
    from app.email import kirim_email_pesanan

    _, pengiriman = email_mock

    with pytest.raises(TidakDitemukan):
        kirim_email_pesanan(
            warung_a,
            data_email["pesanan_id"],
        )

    pengiriman.assert_not_called()


@pytest.mark.parametrize(
    "pesanan_id",
    [str(uuid4()), "id-salah"],
)
def test_email_pesanan_tidak_ditemukan(
    warung_b, pesanan_id, email_mock
):
    from app.email import kirim_email_pesanan

    _, pengiriman = email_mock

    with pytest.raises(TidakDitemukan):
        kirim_email_pesanan(
            warung_b,
            pesanan_id,
        )

    pengiriman.assert_not_called()


def test_email_konfigurasi_kosong(
    data_email, email_mock
):
    from app.email import kirim_email_pesanan

    konfigurasi, pengiriman = email_mock

    konfigurasi.EMAIL_PENYALUR_TIRUAN = ""

    with pytest.raises(RuntimeError):
        kirim_email_pesanan(
            data_email["warung_id"],
            data_email["pesanan_id"],
        )

    pengiriman.assert_not_called()


def test_email_gagal_dikirim(
    data_email, email_mock
):
    from app.email import kirim_email_pesanan

    _, pengiriman = email_mock

    pengiriman.side_effect = RuntimeError(
        "Pengiriman gagal"
    )

    with pytest.raises(RuntimeError):
        kirim_email_pesanan(
            data_email["warung_id"],
            data_email["pesanan_id"],
        )

    pengiriman.assert_called_once()