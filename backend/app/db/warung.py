"""daftar_warung: buat warung + akun pemilik dalam satu transaksi (Tugas S5a).

Pemilik: Syahla. Lihat docs/kontrak.md bagian 8 dan 9.
"""

import re
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.auth import hash_password
from app.database import transaksi
from app.errors import EmailTerpakai, ValidasiGagal
from app.schemas import Sesi


def daftar_warung(
    nama_warung: str,
    wilayah_id: str,
    alamat: str,
    email: str,
    password: str,
) -> Sesi:
    """Membuat warung dan akun pemilik secara atomik."""

    nama_warung = nama_warung.strip()
    wilayah_id = wilayah_id.strip()
    alamat = alamat.strip()
    email = email.strip().lower()

    # Validasi kolom wajib.
    if not nama_warung:
        raise ValidasiGagal("Nama warung wajib diisi")

    if not wilayah_id:
        raise ValidasiGagal("Wilayah wajib diisi")

    if not alamat:
        raise ValidasiGagal("Alamat wajib diisi")

    if not email:
        raise ValidasiGagal("Email wajib diisi")

    # Validasi format email.
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise ValidasiGagal("Email tidak valid")

    # Validasi format UUID wilayah.
    try:
        id_wilayah = UUID(wilayah_id)
    except ValueError:
        raise ValidasiGagal("Wilayah tidak valid") from None

    # Validasi dan hash password.
    hash_tersimpan = hash_password(password)

    try:
        with transaksi() as conn:

            # Pastikan wilayah tersedia.
            wilayah = conn.execute(
                text("""
                    SELECT id
                    FROM wilayah
                    WHERE id = :wilayah_id
                """),
                {"wilayah_id": id_wilayah},
            ).scalar_one_or_none()

            if wilayah is None:
                raise ValidasiGagal("Wilayah tidak ditemukan")

            # Buat warung baru.
            warung_id = conn.execute(
                text("""
                    INSERT INTO warung (
                        nama,
                        wilayah_id,
                        alamat
                    )
                    VALUES (
                        :nama,
                        :wilayah_id,
                        :alamat
                    )
                    RETURNING id
                """),
                {
                    "nama": nama_warung,
                    "wilayah_id": id_wilayah,
                    "alamat": alamat,
                },
            ).scalar_one()

            # Buat akun pemilik warung.
            conn.execute(
                text("""
                    INSERT INTO pengguna (
                        email,
                        hash_password,
                        peran,
                        warung_id
                    )
                    VALUES (
                        :email,
                        :hash_password,
                        'pemilik',
                        :warung_id
                    )
                """),
                {
                    "email": email,
                    "hash_password": hash_tersimpan,
                    "warung_id": warung_id,
                },
            )

    except IntegrityError as exc:
        kode = getattr(exc.orig, "sqlstate", None)
        diagnostik = getattr(exc.orig, "diag", None)
        constraint = getattr(
            diagnostik,
            "constraint_name",
            None,
        )

        if kode == "23505" and constraint == "pengguna_email_key":
            raise EmailTerpakai() from None

        if kode == "23503" and constraint == "warung_wilayah_id_fkey":
            raise ValidasiGagal("Wilayah tidak ditemukan") from None

        raise

    return Sesi(
        email=email,
        peran="pemilik",
        warung_id=str(warung_id),
        nama_warung=nama_warung,
        penyalur_id=None,
        nama_penyalur=None,
        demo=False,
    )