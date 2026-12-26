"""cari_pengguna (Tugas S5a, Syahla), daftar_pengguna dan buat_kasir (Tugas S6e, Isam).

Lihat docs/kontrak.md bagian 8 dan 9.
"""

from sqlalchemy import text

from app.database import transaksi
from app.schemas import Sesi


def cari_pengguna(email: str) -> dict | None:
    """Mencari akun pengguna berdasarkan email."""

    email = email.strip().lower()

    with transaksi() as conn:
        hasil = conn.execute(
            text("""
                SELECT
                    u.email,
                    u.hash_password,
                    u.peran,
                    u.warung_id,
                    u.penyalur_id,
                    w.nama AS nama_warung,
                    p.nama AS nama_penyalur,

                    CASE
                        WHEN u.peran IN ('pemilik', 'kasir')
                            THEN w.aktif
                        WHEN u.peran = 'penyalur'
                            THEN p.aktif
                        WHEN u.peran = 'pengelola'
                            THEN TRUE
                        ELSE FALSE
                    END AS aktif,

                    COALESCE(
                        w.demo,
                        p.demo,
                        FALSE
                    ) AS demo

                FROM pengguna AS u

                LEFT JOIN warung AS w
                    ON u.warung_id = w.id

                LEFT JOIN penyalur AS p
                    ON u.penyalur_id = p.id

                WHERE u.email = :email
            """),
            {"email": email},
        ).mappings().one_or_none()

    if hasil is None:
        return None

    sesi = Sesi(
        email=hasil["email"],
        peran=hasil["peran"],
        warung_id=(
            str(hasil["warung_id"])
            if hasil["warung_id"] is not None
            else None
        ),
        nama_warung=hasil["nama_warung"],
        penyalur_id=(
            str(hasil["penyalur_id"])
            if hasil["penyalur_id"] is not None
            else None
        ),
        nama_penyalur=hasil["nama_penyalur"],
        demo=hasil["demo"],
    )

    return {
        "sesi": sesi,
        "hash_password": hasil["hash_password"],
        "aktif": bool(hasil["aktif"]),
    }