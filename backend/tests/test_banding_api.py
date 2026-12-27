"""Tes endpoint perbandingan Agen (Tugas S3)."""

import pytest

from fastapi.testclient import TestClient
from app.main import app
from scripts.data_seed import buat_data_seed


DATA = buat_data_seed(42)

TELUR = str(
    next(
        barang["id"]
        for barang in DATA["katalog_barang"]
        if barang["nama"] == "Telur Ayam"
    )
)

PAYLOAD = {
    "barang": [
        {
            "katalog_id": TELUR,
            "jumlah": 30,
        }
    ]
}


def test_daftar_penyalur_api(login_tes, warung_a):
    client = login_tes(
        "pemilik",
        warung_id=warung_a,
    )

    respons = client.get("/api/penyalur")

    assert respons.status_code == 200

    hasil = respons.json()

    assert len(hasil) == 3

    for agen in hasil:
        assert set(agen) == {
            "id",
            "nama",
            "telepon",
            "email",
            "alamat",
            "ongkir",
        }


def test_bandingkan_penyalur_api(login_tes, warung_a):
    client = login_tes(
        "pemilik",
        warung_id=warung_a,
    )

    respons = client.post(
        "/api/penyalur/banding",
        json=PAYLOAD,
    )

    assert respons.status_code == 200

    hasil = respons.json()

    assert len(hasil) == 3

    total = [p["total"] for p in hasil]

    assert total == sorted(total)

    for penawaran in hasil:
        assert penawaran["total"] == (
            penawaran["subtotal"]
            + penawaran["ongkir"]
        )


@pytest.mark.parametrize(
    "metode, alamat, body",
    [
        ("GET", "/api/penyalur", None),
        ("POST", "/api/penyalur/banding", PAYLOAD),
    ],
)
def test_banding_tanpa_login(metode, alamat, body):
    client = TestClient(app)

    respons = client.request(
        metode,
        alamat,
        json=body,
    )

    assert respons.status_code == 401


@pytest.mark.parametrize(
    "peran",
    ["kasir", "penyalur", "pengelola"],
)
@pytest.mark.parametrize(
    "metode, alamat, body",
    [
        ("GET", "/api/penyalur", None),
        ("POST", "/api/penyalur/banding", PAYLOAD),
    ],
)
def test_banding_bukan_pemilik(
    login_tes, peran, metode, alamat, body
):
    client = login_tes(peran)

    respons = client.request(
        metode,
        alamat,
        json=body,
    )

    assert respons.status_code == 403
    assert respons.json() == {
        "error": "Khusus pemilik"
    }


@pytest.mark.parametrize(
    "barang",
    [
        [],
        [{"katalog_id": TELUR, "jumlah": 0}],
        [{"katalog_id": TELUR, "jumlah": -1}],
    ],
)
def test_banding_api_input_invalid(
    login_tes, barang
):
    client = login_tes("pemilik")

    respons = client.post(
        "/api/penyalur/banding",
        json={"barang": barang},
    )

    assert respons.status_code == 400