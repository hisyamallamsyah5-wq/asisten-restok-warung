"""Kelas error: StokTidakCukup, UangKurang, SudahDiputuskan, ValidasiGagal, TidakDitemukan, SudahAda,
EmailTerpakai.

Pemilik: Syahla. Lihat Kontrak bersama di dokumen rencana implementasi.
"""

class ErrorDomain(Exception):
    """Kelas dasar untuk seluruh domain error."""

    status_code: int = 400


class StokTidakCukup(ErrorDomain):
    status_code = 409

    def __init__(self, nama: str) -> None:
        super().__init__(f"Stok tidak cukup: {nama}")


class UangKurang(ErrorDomain):
    status_code = 400

    def __init__(self) -> None:
        super().__init__("Uang kurang")


class ValidasiGagal(ErrorDomain):
    status_code = 400

    def __init__(self, pesan: str) -> None:
        super().__init__(f"Validasi: {pesan}")


class SudahDiputuskan(ErrorDomain):
    status_code = 409

    def __init__(self) -> None:
        super().__init__("Sudah diputuskan")


class TidakDitemukan(ErrorDomain):
    status_code = 404

    def __init__(self, pesan: str) -> None:
        super().__init__(pesan)


class SudahAda(ErrorDomain):
    status_code = 409

    def __init__(self, pesan: str) -> None:
        super().__init__(pesan)


class EmailTerpakai(ErrorDomain):
    status_code = 409

    def __init__(self) -> None:
        super().__init__("Email sudah terdaftar")