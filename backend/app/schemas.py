"""Tipe bersama (Pydantic). Sumber utama; frontend/src/lib/types.ts adalah salinannya.

Pemilik: Syahla. Lihat Kontrak bersama di dokumen rencana implementasi.
"""

from typing import Any, Literal

from pydantic import BaseModel


# ==================================================
# TIPE DATA BERSAMA
# ==================================================

StatusRun = Literal[
    "berjalan",
    "menunggu_persetujuan",
    "selesai",
    "gagal",
]

JenisLangkah = Literal[
    "rencana",
    "tool",
    "jawaban",
    "persetujuan",
    "error",
]

NamaToolBerisiko = Literal[
    "kirim_pesanan",
    "ubah_harga_jual",
]

Peran = Literal[
    "pengelola",
    "penyalur",
    "pemilik",
    "kasir",
]

StatusPenyalur = Literal[
    "menunggu",
    "terverifikasi",
    "ditolak",
]

StatusBaris = Literal[
    "cocok",
    "perlu_dicek",
    "salah",
]


# ==================================================
# SESI DAN PENGGUNA
# ==================================================

class Sesi(BaseModel):
    email: str
    peran: Peran
    warung_id: str | None = None
    nama_warung: str | None = None
    penyalur_id: str | None = None
    nama_penyalur: str | None = None
    demo: bool = False


class Wilayah(BaseModel):
    id: str
    nama: str


class Pengguna(BaseModel):
    id: str
    email: str
    peran: Peran


# ==================================================
# KATALOG BARANG
# ==================================================

class KatalogIsi(BaseModel):
    nama: str
    kategori: str
    satuan: str


class KatalogBarang(KatalogIsi):
    id: str
    aktif: bool


# ==================================================
# PRODUK DAN TRANSAKSI
# ==================================================

class Produk(BaseModel):
    id: str
    katalog_id: str
    nama: str
    kategori: str
    satuan: str
    harga_jual: int
    harga_beli_terakhir: int | None
    stok: int
    stok_minimum: int


class ProdukBaru(BaseModel):
    katalog_id: str
    harga_jual: int
    harga_beli_terakhir: int
    stok: int
    stok_minimum: int


class ProdukUbah(BaseModel):
    harga_jual: int
    harga_beli_terakhir: int
    stok_minimum: int


class ItemKeranjang(BaseModel):
    produk_id: str
    jumlah: int


# ==================================================
# PENYALUR
# ==================================================

class PenyalurIsi(BaseModel):
    nama: str
    telepon: str
    email: str
    nib: str
    alamat: str


class PenyalurSaya(PenyalurIsi):
    id: str
    status: StatusPenyalur
    alasan_tolak: str | None = None
    aktif: bool
    dibuat_pada: str


class PenyalurRingkas(BaseModel):
    id: str
    nama: str
    telepon: str
    email: str
    alamat: str
    ongkir: int


class WilayahLayanan(BaseModel):
    wilayah_id: str
    ongkir: int


class HargaIsi(BaseModel):
    harga: int
    minimal_order: int


class HargaPenyalur(HargaIsi):
    katalog_id: str
    nama: str
    satuan: str
    diperbarui_pada: str


# ==================================================
# UNGGAHAN EXCEL
# ==================================================

class PemetaanKolom(BaseModel):
    baris_judul: int
    nama_barang: int
    harga: int
    satuan: int | None = None
    minimal_order: int | None = None


class BarisUnggahan(BaseModel):
    nomor: int
    nama_asli: str
    satuan_asli: str | None
    harga: int | None
    minimal_order: int | None
    katalog_id: str | None
    status: StatusBaris
    pesan: str | None = None


class Unggahan(BaseModel):
    id: str
    nama_berkas: str
    status: Literal["pratinjau", "disimpan"]
    contoh: list[list[str]]
    pemetaan: PemetaanKolom | None
    baris: list[BarisUnggahan]


class PilihanBaris(BaseModel):
    nomor: int
    katalog_id: str | None


# ==================================================
# PERBANDINGAN HARGA
# ==================================================

class KebutuhanBarang(BaseModel):
    katalog_id: str
    jumlah: int


class ItemPenawaran(BaseModel):
    katalog_id: str
    nama: str
    satuan: str
    harga: int
    minimal_order: int
    jumlah_pesan: int
    subtotal: int


class Penawaran(BaseModel):
    penyalur_id: str
    nama_penyalur: str
    items: list[ItemPenawaran]
    tidak_tersedia: list[str]
    subtotal: int
    ongkir: int
    total: int


# ==================================================
# ASISTEN / AGEN AI
# ==================================================

class LangkahAgen(BaseModel):
    run_id: str
    urutan: int
    jenis: JenisLangkah
    tool: str | None = None
    input: Any = None
    output: Any = None
    teks: str | None = None
    dibuat_pada: str


class ItemDraft(BaseModel):
    produk_id: str
    jumlah: int
    alasan: str


class ItemPesanan(BaseModel):
    produk_id: str
    nama: str
    satuan: str
    jumlah: int
    harga_beli: int
    alasan: str


# ==================================================
# PERSETUJUAN TINDAKAN ASISTEN
# ==================================================

class ArgumenKirimPesanan(BaseModel):
    pesanan_id: str
    penyalur_id: str
    nama_penyalur: str
    items: list[ItemPesanan]
    subtotal: int
    ongkir: int
    total: int
    budget: int | None = None


class ArgumenUbahHarga(BaseModel):
    produk_id: str
    nama: str
    harga_lama: int
    harga_baru: int
    alasan: str


class AksiTertunda(BaseModel):
    id: str
    run_id: str
    tool: NamaToolBerisiko
    argumen: dict[str, Any]
    status: Literal["menunggu", "disetujui", "ditolak"]
    alasan_tolak: str | None = None