"""Tes gerbang persetujuan Asisten (Tugas S4).

Pemilik: Syahla.
Email dan kelanjutan run dipalsukan selama pengujian.
"""

import json

from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from unittest.mock import Mock
from uuid import uuid4

import pytest
import resend

from sqlalchemy import text

from app.database import transaksi
from app.db.pesanan import simpan_draft_pesanan
from app.errors import (
    TidakDitemukan,
    ValidasiGagal,
    SudahDiputuskan,
)
from app.schemas import AksiTertunda, ItemDraft


@pytest.fixture
def data_aksi(warung_b):
    """Membuat data sementara untuk pengujian S4."""

    run_id = str(uuid4())
    penyalur_id = str(uuid4())
    aksi_id = str(uuid4())

    with transaksi() as conn:

        wilayah_id = conn.execute(
            text("""
                SELECT wilayah_id
                FROM warung
                WHERE id = :id
            """),
            {"id": warung_b},
        ).scalar_one()

        katalog_id = conn.execute(
            text("""
                SELECT id
                FROM katalog_barang
                WHERE aktif
                ORDER BY id
                LIMIT 1
            """)
        ).scalar_one()

        conn.execute(
            text("""
                INSERT INTO penyalur (
                    id, nama, telepon, email,
                    nib, alamat, status, aktif
                )
                VALUES (
                    :id,
                    'Agen Tes S4',
                    '081234567890',
                    :email,
                    :nib,
                    'Jl. Pengujian',
                    'terverifikasi',
                    TRUE
                )
            """),
            {
                "id": penyalur_id,
                "email": f"{uuid4().hex}@example.com",
                "nib": f"{uuid4().int % 10**13:013d}",
            },
        )

        conn.execute(
            text("""
                INSERT INTO wilayah_penyalur (
                    penyalur_id, wilayah_id, ongkir
                )
                VALUES (
                    :penyalur_id, :wilayah_id, 5000
                )
            """),
            {
                "penyalur_id": penyalur_id,
                "wilayah_id": wilayah_id,
            },
        )

        conn.execute(
            text("""
                INSERT INTO harga_penyalur (
                    penyalur_id, katalog_id,
                    harga, minimal_order
                )
                VALUES (
                    :penyalur_id, :katalog_id,
                    5000, 1
                )
            """),
            {
                "penyalur_id": penyalur_id,
                "katalog_id": katalog_id,
            },
        )

        produk_id = conn.execute(
            text("""
                INSERT INTO produk (
                    warung_id,
                    katalog_id,
                    harga_jual,
                    harga_beli_terakhir,
                    stok,
                    stok_minimum
                )
                VALUES (
                    :warung_id,
                    :katalog_id,
                    8000,
                    4000,
                    10,
                    2
                )
                RETURNING CAST(id AS text)
            """),
            {
                "warung_id": warung_b,
                "katalog_id": katalog_id,
            },
        ).scalar_one()

        conn.execute(
            text("""
                INSERT INTO run_agen (
                    id, warung_id, perintah, status
                )
                VALUES (
                    :run_id,
                    :warung_id,
                    'Tes persetujuan',
                    'menunggu_persetujuan'
                )
            """),
            {
                "run_id": run_id,
                "warung_id": warung_b,
            },
        )

    try:
        draft = simpan_draft_pesanan(
            warung_b,
            run_id,
            penyalur_id,
            [
                ItemDraft(
                    produk_id=produk_id,
                    jumlah=4,
                    alasan="Restok barang",
                )
            ],
            100000,
        )

        with transaksi() as conn:
            conn.execute(
                text("""
                    INSERT INTO aksi_tertunda (
                        id,
                        warung_id,
                        run_id,
                        tool,
                        argumen,
                        status
                    )
                    VALUES (
                        :id,
                        :warung_id,
                        :run_id,
                        'kirim_pesanan',
                        CAST(:argumen AS jsonb),
                        'menunggu'
                    )
                """),
                {
                    "id": aksi_id,
                    "warung_id": warung_b,
                    "run_id": run_id,
                    "argumen": json.dumps(
                        draft.model_dump(mode="json")
                    ),
                },
            )

        yield {
            "warung_id": warung_b,
            "run_id": run_id,
            "aksi_id": aksi_id,
            "produk_id": produk_id,
            "penyalur_id": penyalur_id,
            "pesanan_id": draft.pesanan_id,
        }

    finally:

        # Membersihkan seluruh data sementara.
        with transaksi() as conn:

            conn.execute(
                text("""
                    DELETE FROM aksi_tertunda
                    WHERE run_id = :id
                """),
                {"id": run_id},
            )

            conn.execute(
                text("""
                    DELETE FROM pesanan_penyalur
                    WHERE run_id = :id
                """),
                {"id": run_id},
            )

            conn.execute(
                text("""
                    DELETE FROM run_agen
                    WHERE id = :id
                """),
                {"id": run_id},
            )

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


def baca_aksi(aksi_id):
    """Membaca status aksi langsung dari database."""

    with transaksi() as conn:
        hasil = conn.execute(
            text("""
                SELECT *
                FROM aksi_tertunda
                WHERE id = :id
            """),
            {"id": aksi_id},
        ).mappings().one()

    return dict(hasil)


def baca_pesanan(pesanan_id):
    """Membaca data pesanan langsung dari database."""

    with transaksi() as conn:
        hasil = conn.execute(
            text("""
                SELECT *
                FROM pesanan_penyalur
                WHERE id = :id
            """),
            {"id": pesanan_id},
        ).mappings().one()

    return dict(hasil)


@pytest.fixture
def mock_aksi(monkeypatch):
    """Memalsukan fungsi Naira dan pengiriman email."""

    from app import persetujuan

    def ambil_aksi_palsu(warung_id, aksi_id):

        with transaksi() as conn:
            hasil = conn.execute(
                text("""
                    SELECT
                        CAST(id AS text) AS id,
                        CAST(run_id AS text) AS run_id,
                        tool,
                        argumen,
                        status,
                        alasan_tolak
                    FROM aksi_tertunda
                    WHERE id = :aksi_id
                        AND warung_id = :warung_id
                """),
                {
                    "aksi_id": aksi_id,
                    "warung_id": warung_id,
                },
            ).mappings().one_or_none()

        if hasil is None:
            raise TidakDitemukan(
                "Aksi tidak ditemukan"
            )

        return AksiTertunda(**hasil)

    email = Mock(
        return_value={"terkirim": True}
    )

    lanjutkan = Mock(
        return_value="selesai"
    )

    monkeypatch.setattr(
        persetujuan,
        "ambil_aksi",
        ambil_aksi_palsu,
        raising=False,
    )

    monkeypatch.setattr(
        persetujuan,
        "kirim_email_pesanan",
        email,
        raising=False,
    )

    monkeypatch.setattr(
        persetujuan,
        "lanjutkan_run",
        lanjutkan,
        raising=False,
    )

    # Mencegah pengiriman email sungguhan.
    monkeypatch.setattr(
        resend.Emails,
        "send",
        Mock(
            side_effect=AssertionError(
                "Tes tidak boleh mengirim email sungguhan"
            )
        ),
    )

    return email, lanjutkan


def test_setujui_dua_kali_bersamaan(
    data_aksi, mock_aksi
):
    from app.persetujuan import setujui_aksi

    d = data_aksi
    email, lanjutkan = mock_aksi

    barrier = Barrier(2)

    def jalankan():
        barrier.wait(timeout=10)

        try:
            hasil = setujui_aksi(
                d["warung_id"],
                d["aksi_id"],
            )

            return hasil["status"]

        except SudahDiputuskan:
            return "sudah_diputuskan"

    with ThreadPoolExecutor(
        max_workers=2
    ) as executor:

        pertama = executor.submit(jalankan)
        kedua = executor.submit(jalankan)

        hasil = [
            pertama.result(timeout=30),
            kedua.result(timeout=30),
        ]

    assert sorted(hasil) == [
        "disetujui",
        "sudah_diputuskan",
    ]

    email.assert_called_once_with(
        d["warung_id"],
        d["pesanan_id"],
    )

    lanjutkan.assert_called_once()

    assert baca_aksi(
        d["aksi_id"]
    )["status"] == "disetujui"

    assert baca_pesanan(
        d["pesanan_id"]
    )["status"] == "dikirim"


def test_setujui_jumlah_diubah(
    data_aksi, mock_aksi
):
    from app.persetujuan import setujui_aksi

    d = data_aksi
    email, _ = mock_aksi

    def periksa_sebelum_email(
        warung_id, pesanan_id
    ):

        pesanan = baca_pesanan(pesanan_id)

        assert pesanan["items"][0]["jumlah"] == 8
        assert pesanan["items"][0]["harga_beli"] == 5000

        assert pesanan["subtotal"] == 40000
        assert pesanan["ongkir"] == 5000
        assert pesanan["total"] == 45000

        return {"terkirim": True}

    email.side_effect = periksa_sebelum_email

    hasil = setujui_aksi(
        d["warung_id"],
        d["aksi_id"],
        [
            {
                "produk_id": d["produk_id"],
                "jumlah": 8,
            }
        ],
    )

    assert hasil == {"status": "disetujui"}

    email.assert_called_once()

    pesanan = baca_pesanan(d["pesanan_id"])

    assert pesanan["total"] == 45000

    assert baca_aksi(
        d["aksi_id"]
    )["argumen"]["total"] == 45000


@pytest.mark.parametrize(
    "status,aktif",
    [
        ("terverifikasi", False),
        ("ditolak", True),
    ],
)
def test_setujui_agen_tidak_layak(
    data_aksi, mock_aksi, status, aktif
):
    from app.persetujuan import setujui_aksi

    d = data_aksi
    email, lanjutkan = mock_aksi

    with transaksi() as conn:
        conn.execute(
            text("""
                UPDATE penyalur
                SET status = :status,
                    aktif = :aktif
                WHERE id = :id
            """),
            {
                "status": status,
                "aktif": aktif,
                "id": d["penyalur_id"],
            },
        )

    with pytest.raises(ValidasiGagal):
        setujui_aksi(
            d["warung_id"],
            d["aksi_id"],
        )

    assert baca_aksi(
        d["aksi_id"]
    )["status"] == "menunggu"

    email.assert_not_called()
    lanjutkan.assert_not_called()


def test_setujui_jumlah_nol(
    data_aksi, mock_aksi
):
    from app.persetujuan import setujui_aksi

    d = data_aksi
    email, lanjutkan = mock_aksi

    with pytest.raises(ValidasiGagal):
        setujui_aksi(
            d["warung_id"],
            d["aksi_id"],
            [
                {
                    "produk_id": d["produk_id"],
                    "jumlah": 0,
                }
            ],
        )

    assert baca_aksi(
        d["aksi_id"]
    )["status"] == "menunggu"

    email.assert_not_called()
    lanjutkan.assert_not_called()


@pytest.mark.parametrize(
    "keputusan",
    ["setujui", "tolak"],
)
def test_aksi_antarwarung(
    warung_a, data_aksi, mock_aksi, keputusan
):
    from app.persetujuan import (
        setujui_aksi,
        tolak_aksi,
    )

    d = data_aksi
    email, lanjutkan = mock_aksi

    with pytest.raises(TidakDitemukan):

        if keputusan == "setujui":
            setujui_aksi(
                warung_a,
                d["aksi_id"],
            )

        else:
            tolak_aksi(
                warung_a,
                d["aksi_id"],
                "Tidak setuju",
            )

    assert baca_aksi(
        d["aksi_id"]
    )["status"] == "menunggu"

    email.assert_not_called()
    lanjutkan.assert_not_called()


def test_tolak_aksi(
    data_aksi, mock_aksi
):
    from app.persetujuan import tolak_aksi

    d = data_aksi
    email, lanjutkan = mock_aksi

    hasil = tolak_aksi(
        d["warung_id"],
        d["aksi_id"],
        "Terlalu mahal",
    )

    assert hasil == {"status": "ditolak"}

    aksi = baca_aksi(d["aksi_id"])

    assert aksi["status"] == "ditolak"
    assert aksi["alasan_tolak"] == "Terlalu mahal"

    email.assert_not_called()

    lanjutkan.assert_called_once_with(
        d["warung_id"],
        d["run_id"],
        {
            "tool": "kirim_pesanan",
            "disetujui": False,
            "alasan": "Terlalu mahal",
        },
    )


def test_tolak_alasan_kosong(
    data_aksi, mock_aksi
):
    from app.persetujuan import tolak_aksi

    d = data_aksi
    email, lanjutkan = mock_aksi

    with pytest.raises(ValidasiGagal):
        tolak_aksi(
            d["warung_id"],
            d["aksi_id"],
            "   ",
        )

    assert baca_aksi(
        d["aksi_id"]
    )["status"] == "menunggu"

    email.assert_not_called()
    lanjutkan.assert_not_called()

# =====================================
# TES ENDPOINT API PERSETUJUAN
# =====================================

from fastapi.testclient import TestClient
from app.main import app


def test_api_setujui_aksi(
    login_tes, data_aksi, mock_aksi
):
    client = login_tes("pemilik")
    aksi_id = data_aksi["aksi_id"]

    respons = client.post(
        f"/api/aksi/{aksi_id}/setujui",
        json={},
    )

    assert respons.status_code == 200
    assert respons.json() == {
        "status": "disetujui"
    }


def test_api_tolak_aksi(
    login_tes, data_aksi, mock_aksi
):
    client = login_tes("pemilik")
    aksi_id = data_aksi["aksi_id"]

    respons = client.post(
        f"/api/aksi/{aksi_id}/tolak",
        json={"alasan": "Terlalu mahal"},
    )

    assert respons.status_code == 200
    assert respons.json() == {
        "status": "ditolak"
    }


@pytest.mark.parametrize(
    "tindakan", ["setujui", "tolak"]
)
def test_api_aksi_tanpa_login(
    data_aksi, tindakan
):
    client = TestClient(app)
    aksi_id = data_aksi["aksi_id"]

    respons = client.post(
        f"/api/aksi/{aksi_id}/{tindakan}",
        json={"alasan": "Tes"},
    )

    assert respons.status_code == 401


@pytest.mark.parametrize(
    "peran", ["kasir", "penyalur", "pengelola"]
)
@pytest.mark.parametrize(
    "tindakan", ["setujui", "tolak"]
)
def test_api_aksi_bukan_pemilik(
    login_tes, data_aksi, peran, tindakan
):
    client = login_tes(peran)
    aksi_id = data_aksi["aksi_id"]

    respons = client.post(
        f"/api/aksi/{aksi_id}/{tindakan}",
        json={"alasan": "Tes"},
    )

    assert respons.status_code == 403


def test_api_setujui_dua_kali(
    login_tes, data_aksi, mock_aksi
):
    client = login_tes("pemilik")
    aksi_id = data_aksi["aksi_id"]

    url = f"/api/aksi/{aksi_id}/setujui"

    pertama = client.post(url, json={})
    kedua = client.post(url, json={})

    assert pertama.status_code == 200
    assert kedua.status_code == 409


def test_api_tolak_alasan_kosong(
    login_tes, data_aksi, mock_aksi
):
    client = login_tes("pemilik")
    aksi_id = data_aksi["aksi_id"]

    respons = client.post(
        f"/api/aksi/{aksi_id}/tolak",
        json={"alasan": "   "},
    )

    assert respons.status_code == 400

@pytest.mark.parametrize(
    "harga_baru", [9000, -1]
)
def test_setujui_ubah_harga_jual(
    warung_b,
    data_aksi,
    mock_aksi,
    monkeypatch,
    harga_baru,
):
    import json
    from unittest.mock import Mock

    from app import persetujuan
    from app.errors import ValidasiGagal

    aksi_id = data_aksi["aksi_id"]
    produk_id = data_aksi["produk_id"]

    email = Mock(return_value={"terkirim": True})
    lanjut = Mock(return_value="selesai")

    monkeypatch.setattr(
        persetujuan, "kirim_email_pesanan", email
    )

    monkeypatch.setattr(
        persetujuan, "lanjutkan_run", lanjut
    )

    argumen = {
        "produk_id": produk_id,
        "nama": "Barang Tes",
        "harga_lama": 8000,
        "harga_baru": harga_baru,
        "alasan": "Penyesuaian harga jual",
    }

    with transaksi() as conn:
        conn.execute(
            text("""
                UPDATE aksi_tertunda
                SET tool = 'ubah_harga_jual',
                    argumen = CAST(:argumen AS jsonb)
                WHERE id = :id
                  AND warung_id = :warung_id
            """),
            {
                "argumen": json.dumps(argumen),
                "id": aksi_id,
                "warung_id": warung_b,
            },
        )

    if harga_baru < 0:
        with pytest.raises(ValidasiGagal):
            persetujuan.setujui_aksi(
                warung_b, aksi_id
            )

        harga_harapan = 8000
        status_harapan = "menunggu"

        lanjut.assert_not_called()

    else:
        hasil = persetujuan.setujui_aksi(
            warung_b, aksi_id
        )

        assert hasil == {"status": "disetujui"}

        harga_harapan = harga_baru
        status_harapan = "disetujui"

        lanjut.assert_called_once()

    with transaksi() as conn:
        harga = conn.execute(
            text("""
                SELECT harga_jual
                FROM produk
                WHERE id = :id
                  AND warung_id = :warung_id
            """),
            {
                "id": produk_id,
                "warung_id": warung_b,
            },
        ).scalar_one()

        status = conn.execute(
            text("""
                SELECT status
                FROM aksi_tertunda
                WHERE id = :id
                  AND warung_id = :warung_id
            """),
            {
                "id": aksi_id,
                "warung_id": warung_b,
            },
        ).scalar_one()

    assert harga == harga_harapan
    assert status == status_harapan

    email.assert_not_called()