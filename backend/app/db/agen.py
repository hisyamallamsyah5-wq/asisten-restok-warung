"""Simpan run, langkah, riwayat; ambil_aksi.

Pemilik: Naira. Lihat Kontrak bersama di dokumen rencana implementasi.
"""

import json

from sqlalchemy import text

from app.database import transaksi
from app.errors import TidakDitemukan
from app.schemas import AksiTertunda


def simpan_aksi(warung_id: str, run_id: str, tool: str, argumen: dict) -> AksiTertunda:
    """Simpan tool berisiko sebagai aksi yang menunggu keputusan pemilik."""
    with transaksi() as conn:
        # INSERT ... SELECT dari run_agen: run milik warung lain tidak menghasilkan baris apa pun.
        aksi = conn.execute(text("""
            INSERT INTO aksi_tertunda (warung_id, run_id, tool, argumen)
            SELECT warung_id, id, :tool, CAST(:argumen AS jsonb)
            FROM run_agen WHERE id = :run_id AND warung_id = :warung_id
            RETURNING CAST(id AS text) AS id, CAST(run_id AS text) AS run_id, tool, argumen,
                      status, alasan_tolak
        """), {"warung_id": warung_id, "run_id": run_id, "tool": tool,
               "argumen": json.dumps(argumen)}).mappings().first()
    if aksi is None:
        raise TidakDitemukan("Run tidak ditemukan")
    return AksiTertunda(**aksi)
