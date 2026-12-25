"""DEKLARASI_TOOL (9 tool) dan TOOL_BERISIKO.

Pemilik: Naira. Lihat Kontrak bersama di dokumen rencana implementasi.
"""

from google.genai import types

TOOL_BERISIKO = ["kirim_pesanan", "ubah_harga_jual"]
NAMA_TOOL = [
    "tulis_rencana", "cek_stok", "lihat_penjualan", "hitung_kebutuhan", "bandingkan_agen",
    "buat_draft_pesanan", "simpan_laporan", *TOOL_BERISIKO,
]

TEKS = {"type": "string"}
JUMLAH = {"type": "integer", "minimum": 1}
TANGGAL = {"type": "string", "description": "Tanggal WIB, format YYYY-MM-DD"}


def _daftar(isi: dict) -> dict:
    return {"type": "array", "items": isi, "minItems": 1}


def _objek(wajib: list[str], **kolom: dict) -> dict:
    return {"type": "object", "properties": kolom, "required": wajib}


def _tool(nama: str, deskripsi: str, parameter: dict) -> types.FunctionDeclaration:
    return types.FunctionDeclaration(
        name=nama, description=deskripsi, parameters_json_schema=parameter)


# Deskripsi ini dibaca Gemini untuk memilih tool. warung_id sengaja tidak ada di sini:
# server yang mengisinya dari sesi login.
DEKLARASI_TOOL = [
    _tool(
        "tulis_rencana",
        "Tulis daftar langkah sebelum mengerjakan tugas yang butuh lebih dari satu langkah. "
        "Tampil sebagai checklist di layar pemilik.",
        _objek(["langkah"], langkah=_daftar(_objek(
            ["judul", "tool"],
            judul={**TEKS, "description": "Kalimat singkat, misalnya: Cek stok semua barang"},
            tool={**TEKS, "enum": NAMA_TOOL[1:],
                  "description": "Tool yang dipakai di langkah ini"},
        ))),
    ),
    _tool(
        "cek_stok",
        "Baca stok, stok minimum, harga jual, dan harga beli terakhir barang di warung. "
        "Kosongkan produk_ids untuk semua barang. Hasilnya berisi id (produk_id) dan katalog_id.",
        _objek([], produk_ids={"type": "array", "items": TEKS}),
    ),
    _tool(
        "lihat_penjualan",
        "Jumlah terjual, omzet, dan laba kotor per barang dalam satu periode.",
        _objek(["mulai", "selesai"], mulai=TANGGAL, selesai=TANGGAL),
    ),
    _tool(
        "hitung_kebutuhan",
        "Hitung jumlah yang perlu dibeli tiap barang dari penjualan 28 hari terakhir, stok, dan "
        "stok minimum. Pakai hasilnya, jangan menghitung sendiri. "
        "Kosongkan produk_ids untuk semua barang.",
        _objek(["hari_target"],
               hari_target={**JUMLAH, "maximum": 90,
                            "description": "Stok disiapkan untuk berapa hari, misalnya 7"},
               produk_ids={"type": "array", "items": TEKS}),
    ),
    _tool(
        "bandingkan_agen",
        "Bandingkan semua Agen yang melayani warung ini untuk daftar barang: harga, minimal order, "
        "ongkir, dan total. Urutan pertama adalah yang paling lengkap lalu paling murah totalnya.",
        _objek(["barang"], barang=_daftar(_objek(
            ["katalog_id", "jumlah"], katalog_id=TEKS, jumlah=JUMLAH))),
    ),
    _tool(
        "buat_draft_pesanan",
        "Simpan draft pesanan ke satu Agen. Harga, ongkir, dan total diisi server. "
        "Setelah berhasil, panggil kirim_pesanan dengan pesanan_id dari hasilnya.",
        _objek(["penyalur_id", "items"],
               penyalur_id={**TEKS, "description": "Dari hasil bandingkan_agen"},
               items=_daftar(_objek(
                   ["produk_id", "jumlah", "alasan"],
                   produk_id={**TEKS, "description": "id barang dari hasil cek_stok"},
                   jumlah=JUMLAH,
                   alasan={**TEKS, "description": "Alasan singkat berdasarkan data, "
                                                  "misalnya: sisa 2 kg, laku 30 kg per minggu"})),
               budget={**JUMLAH, "description": "Wajib diisi kalau pemilik menyebut budget, "
                                                "dalam Rupiah, misalnya 2000000"}),
    ),
    _tool(
        "simpan_laporan",
        "Simpan laporan penjualan supaya bisa dibuka lagi di halaman Laporan.",
        _objek(["mulai", "selesai", "isi"], mulai=TANGGAL, selesai=TANGGAL,
               isi={**TEKS, "description": "Isi laporan dalam markdown. "
                                           "Semua angka dari hasil lihat_penjualan"}),
    ),
    _tool(
        "kirim_pesanan",
        "Ajukan draft pesanan untuk dikirim ke Agen. Tidak langsung terkirim: "
        "pemilik harus menekan Setujui dulu.",
        _objek(["pesanan_id"],
               pesanan_id={**TEKS, "description": "Dari hasil buat_draft_pesanan"}),
    ),
    _tool(
        "ubah_harga_jual",
        "Usulkan harga jual baru untuk satu barang. Tidak langsung berubah: "
        "pemilik harus menekan Setujui dulu.",
        _objek(["produk_id", "harga_baru", "alasan"], produk_id=TEKS,
               harga_baru={**JUMLAH, "description": "Harga jual baru per satuan, dalam Rupiah"},
               alasan=TEKS),
    ),
]
