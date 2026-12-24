"""Tes domain error dan respons HTTP.

Pemilik: Syahla.
"""

import pytest
from fastapi.testclient import TestClient

from app import errors
from app.main import app


@pytest.mark.parametrize(
    "nama_kelas, argumen, status, pesan",
    [
        (
            "StokTidakCukup",
            ("Telur Ayam",),
            409,
            "Stok tidak cukup: Telur Ayam",
        ),
        (
            "UangKurang",
            (),
            400,
            "Uang kurang",
        ),
        (
            "ValidasiGagal",
            ("jumlah harus lebih dari 0",),
            400,
            "Validasi: jumlah harus lebih dari 0",
        ),
        (
            "SudahDiputuskan",
            (),
            409,
            "Sudah diputuskan",
        ),
        (
            "TidakDitemukan",
            ("Struk tidak ditemukan",),
            404,
            "Struk tidak ditemukan",
        ),
        (
            "SudahAda",
            ("Barang sudah ada di warung",),
            409,
            "Barang sudah ada di warung",
        ),
        (
            "EmailTerpakai",
            (),
            409,
            "Email sudah terdaftar",
        ),
    ],
)
def test_domain_error(nama_kelas, argumen, status, pesan):
    kelas_error = getattr(errors, nama_kelas)
    error = kelas_error(*argumen)

    assert isinstance(error, Exception)
    assert error.status_code == status
    assert str(error) == pesan

@pytest.fixture
def client_error():
    from fastapi import FastAPI

    aplikasi = FastAPI()
    aplikasi.exception_handlers.update(
        app.exception_handlers
    )

    @aplikasi.get("/uji/stok")
    def uji_stok():
        raise errors.StokTidakCukup("Telur Ayam")

    @aplikasi.get("/uji/validasi")
    def uji_validasi(jumlah: int):
        return {"jumlah": jumlah}

    @aplikasi.get("/uji/server")
    def uji_server():
        raise RuntimeError("Simulasi error internal")

    with TestClient(
        aplikasi,
        raise_server_exceptions=False,
    ) as client:
        yield client


def test_respons_domain_error(client_error):
    respons = client_error.get("/uji/stok")

    assert respons.status_code == 409
    assert respons.json() == {
        "error": "Stok tidak cukup: Telur Ayam"
    }


def test_respons_validasi(client_error):
    respons = client_error.get(
        "/uji/validasi?jumlah=abc"
    )

    assert respons.status_code == 400
    assert "error" in respons.json()
    assert isinstance(respons.json()["error"], str)


def test_respons_error_server(client_error):
    respons = client_error.get("/uji/server")

    assert respons.status_code == 500
    assert respons.json() == {
        "error": "Terjadi kesalahan di server"
    }