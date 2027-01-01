"""Isi ulang data demo dengan buat_data_seed(42) + akun pemilik, kasir, penyalur, dan pengelola.

Baris milik warung dan Agen lain tidak disentuh.

    python -m scripts.seed --tes   # ke DATABASE_URL_TEST
    python -m scripts.seed         # ke DATABASE_URL (database utama)

Pemilik: Isam. Lihat docs/kontrak.md bagian 13.
"""

import sys

import bcrypt
from sqlalchemy import Connection, text

from app.config import konfigurasi
from app.database import buat_engine
from scripts.data_seed import buat_data_seed

BENIH = 42
ENV_PASSWORD = {
    "pemilik": "PASSWORD_DEMO_PEMILIK",
    "kasir": "PASSWORD_DEMO_KASIR",
    "penyalur": "PASSWORD_DEMO_PENYALUR",
    "pengelola": "PASSWORD_PENGELOLA",
}


def isi_ulang_demo(conn: Connection, data: dict) -> None:
    """Kembalikan warung demo, Agen demo, dan katalog seed ke data awal.

    Dipakai juga oleh POST /api/demo/reset (S5b). Panggil di dalam satu transaksi
    (engine.begin()). Baris warung, penyalur, dan pengguna tidak pernah dihapus.
    """
    conn.execute(text("""
        INSERT INTO wilayah (id, nama) VALUES (:id, :nama)
        ON CONFLICT (id) DO UPDATE SET nama = excluded.nama
    """), data["wilayah"])
    conn.execute(text("""
        INSERT INTO katalog_barang (id, nama, kategori, satuan, aktif)
        VALUES (:id, :nama, :kategori, :satuan, :aktif)
        ON CONFLICT (id) DO UPDATE SET nama = excluded.nama, kategori = excluded.kategori,
            satuan = excluded.satuan, aktif = excluded.aktif
    """), data["katalog_barang"])

    # --- warung demo ---
    conn.execute(text("""
        INSERT INTO warung (id, nama, wilayah_id, alamat, aktif, demo)
        VALUES (:id, :nama, :wilayah_id, :alamat, :aktif, :demo)
        ON CONFLICT (id) DO UPDATE SET nama = excluded.nama, wilayah_id = excluded.wilayah_id,
            alamat = excluded.alamat, aktif = excluded.aktif, demo = excluded.demo
    """), data["warung"])
    milik_demo = {"warung_id": data["warung"]["id"]}
    # Urutannya penting: yang merujuk dihapus dulu. item_transaksi dan langkah_agen
    # ikut terhapus bersama induknya (ON DELETE CASCADE).
    conn.execute(text("DELETE FROM aksi_tertunda WHERE warung_id = :warung_id"), milik_demo)
    conn.execute(text("DELETE FROM pesanan_penyalur WHERE warung_id = :warung_id"), milik_demo)
    conn.execute(text("DELETE FROM laporan WHERE warung_id = :warung_id"), milik_demo)
    conn.execute(text("DELETE FROM run_agen WHERE warung_id = :warung_id"), milik_demo)
    conn.execute(text("DELETE FROM transaksi WHERE warung_id = :warung_id"), milik_demo)
    conn.execute(text("DELETE FROM penomoran_struk WHERE warung_id = :warung_id"), milik_demo)
    conn.execute(text("DELETE FROM produk WHERE warung_id = :warung_id"), milik_demo)
    conn.execute(text("""
        INSERT INTO produk (id, warung_id, katalog_id, harga_jual, harga_beli_terakhir,
                            stok, stok_minimum, aktif)
        VALUES (:id, :warung_id, :katalog_id, :harga_jual, :harga_beli_terakhir,
                :stok, :stok_minimum, :aktif)
    """), data["produk"])
    conn.execute(text("""
        INSERT INTO transaksi (id, warung_id, nomor_struk, metode, total, uang_diterima,
                               kembalian, dibuat_pada)
        VALUES (:id, :warung_id, :nomor_struk, :metode, :total, :uang_diterima,
                :kembalian, :dibuat_pada)
    """), data["transaksi"])
    conn.execute(text("""
        INSERT INTO item_transaksi (id, transaksi_id, produk_id, nama_saat_itu, jumlah,
                                    harga_jual_saat_itu, harga_beli_saat_itu)
        VALUES (:id, :transaksi_id, :produk_id, :nama_saat_itu, :jumlah,
                :harga_jual_saat_itu, :harga_beli_saat_itu)
    """), data["item_transaksi"])

    # --- Agen demo ---
    conn.execute(text("""
        INSERT INTO penyalur (id, nama, telepon, email, nib, alamat, status, alasan_tolak,
                              aktif, demo)
        VALUES (:id, :nama, :telepon, :email, :nib, :alamat, :status, :alasan_tolak,
                :aktif, :demo)
        ON CONFLICT (id) DO UPDATE SET nama = excluded.nama, telepon = excluded.telepon,
            email = excluded.email, nib = excluded.nib, alamat = excluded.alamat,
            status = excluded.status, alasan_tolak = excluded.alasan_tolak,
            aktif = excluded.aktif, demo = excluded.demo
    """), data["penyalur"])
    agen_demo = [{"penyalur_id": p["id"]} for p in data["penyalur"]]
    conn.execute(text("DELETE FROM wilayah_penyalur WHERE penyalur_id = :penyalur_id"), agen_demo)
    conn.execute(text("DELETE FROM harga_penyalur WHERE penyalur_id = :penyalur_id"), agen_demo)
    conn.execute(text("""
        INSERT INTO wilayah_penyalur (penyalur_id, wilayah_id, ongkir)
        VALUES (:penyalur_id, :wilayah_id, :ongkir)
    """), data["wilayah_penyalur"])
    conn.execute(text("""
        INSERT INTO harga_penyalur (penyalur_id, katalog_id, harga, minimal_order)
        VALUES (:penyalur_id, :katalog_id, :harga, :minimal_order)
    """), data["harga_penyalur"])


def isi_akun_demo(conn: Connection, data: dict, password: dict[str, str]) -> None:
    """Buat atau perbarui empat akun demo. password: peran -> password asli."""
    akun = [
        {**a, "hash_password": bcrypt.hashpw(
            password[a["peran"]].encode(), bcrypt.gensalt()).decode()}
        for a in data["pengguna"]
    ]
    conn.execute(text("""
        INSERT INTO pengguna (id, email, hash_password, peran, warung_id, penyalur_id)
        VALUES (:id, :email, :hash_password, :peran, :warung_id, :penyalur_id)
        ON CONFLICT (id) DO UPDATE SET email = excluded.email,
            hash_password = excluded.hash_password
    """), akun)


def main() -> None:
    mode_tes = "--tes" in sys.argv[1:]

    nama_url = (
        "DATABASE_URL_TEST"
        if mode_tes
        else "DATABASE_URL"
    )

    url = getattr(konfigurasi, nama_url)

    kosong = [
        nama
        for nama in (nama_url, *ENV_PASSWORD.values())
        if not getattr(konfigurasi, nama)
    ]

    if kosong:
        sys.exit(
            "Isi dulu di backend/.env: "
            + ", ".join(kosong)
        )

    if mode_tes and url == konfigurasi.DATABASE_URL:
        sys.exit(
            "Database tes tidak boleh sama dengan database utama"
        )

    password = {
        peran: getattr(konfigurasi, nama)
        for peran, nama in ENV_PASSWORD.items()
    }

    pendek = [
        ENV_PASSWORD[peran]
        for peran, isi in password.items()
        if len(isi) < 8
    ]

    if pendek:
        sys.exit(
            "Password minimal 8 karakter: "
            + ", ".join(pendek)
        )

    data = buat_data_seed(BENIH)
    engine = buat_engine(url)

    try:
        with engine.begin() as conn:
            isi_ulang_demo(conn, data)
            isi_akun_demo(conn, data, password)
    finally:
        engine.dispose()

    print(
        f"Selesai mengisi {nama_url}: "
        f"{len(data['produk'])} produk, "
        f"{len(data['transaksi'])} transaksi, "
        f"{len(data['penyalur'])} Agen, "
        f"{len(data['pengguna'])} akun."
    )


if __name__ == "__main__":
    main()