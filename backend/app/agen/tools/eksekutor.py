"""jalankan_tool: satu cabang per nama tool; tool berisiko hanya ditunda.

Pemilik: Naira. Lihat Kontrak bersama di dokumen rencana implementasi.
"""

import logging
from datetime import date, datetime, timedelta

from pydantic import TypeAdapter, ValidationError

from app.agen.tools.definisi import NAMA_TOOL
from app.agen.tools.hitung import hitung_kebutuhan
from app.db import agen, banding, laporan, pesanan, produk, transaksi
from app.errors import ErrorDomain, TidakDitemukan, ValidasiGagal
from app.format import WIB
from app.schemas import ArgumenUbahHarga, ItemDraft, KebutuhanBarang

logger = logging.getLogger(__name__)

HasilTool = dict   # {"ok": True, "data"} | {"ok": False, "error"} | {"tertunda": AksiTertunda}

# Gemini kadang mengirim 30.0 untuk 30. Pecahan seperti 1.5 tetap ditolak.
ANGKA = TypeAdapter(int)
DAFTAR_ID = TypeAdapter(list[str] | None)
DAFTAR_DRAFT = TypeAdapter(list[ItemDraft])
DAFTAR_KEBUTUHAN = TypeAdapter(list[KebutuhanBarang])


def jalankan_tool(nama: str, args: dict, ctx: dict) -> HasilTool:
    """Jalankan satu tool yang diminta model. Tidak pernah melempar error.

    ctx = {"warung_id", "run_id", "budget"?}. Pakai dict yang sama selama satu putaran:
    draft yang dibuat dicatat di ctx["draft"] supaya kirim_pesanan memakai angka dari server.
    """
    fungsi = _TOOL.get(nama)
    if fungsi is None:
        return {"ok": False, "error": f"Tool tidak dikenal: {nama}"}
    try:
        return fungsi(args if isinstance(args, dict) else {}, ctx)
    except ErrorDomain as e:
        return {"ok": False, "error": str(e)}
    except (KeyError, TypeError, ValidationError) as e:
        logger.info("Argumen %s tidak valid: %s", nama, type(e).__name__)
        return {"ok": False, "error": f"Argumen {nama} tidak lengkap atau salah bentuk"}
    except Exception:
        # Rinciannya hanya di log: pesan error database bisa memuat alamat dan password.
        logger.exception("Tool %s gagal", nama)
        return {"ok": False, "error": f"Tool {nama} gagal dijalankan"}


def _berhasil(data) -> HasilTool:
    return {"ok": True, "data": data}


def _isi(daftar) -> list[dict]:
    return [baris.model_dump() for baris in daftar]


def _angka_positif(nilai, nama: str) -> int:
    angka = ANGKA.validate_python(nilai)
    if angka <= 0:
        raise ValidasiGagal(f"{nama} harus lebih dari 0")
    return angka


def _periode(args: dict) -> tuple[str, str]:
    try:
        mulai, selesai = date.fromisoformat(args["mulai"]), date.fromisoformat(args["selesai"])
    except ValueError:
        raise ValidasiGagal("tanggal harus berformat YYYY-MM-DD") from None
    if mulai > selesai:
        raise ValidasiGagal("tanggal mulai harus sebelum tanggal selesai")
    return mulai.isoformat(), selesai.isoformat()


# --- tool biasa ---


def _tulis_rencana(args: dict, ctx: dict) -> HasilTool:
    langkah = [{"judul": str(b["judul"]), "tool": b["tool"]} for b in args["langkah"]]
    if not langkah or any(b["tool"] not in NAMA_TOOL for b in langkah):
        raise ValidasiGagal("setiap langkah harus menyebut tool yang ada")
    return _berhasil({"langkah": langkah})


def _cek_stok(args: dict, ctx: dict) -> HasilTool:
    produk_ids = DAFTAR_ID.validate_python(args.get("produk_ids")) or None
    return _berhasil(_isi(produk.ambil_stok(ctx["warung_id"], produk_ids)))


def _lihat_penjualan(args: dict, ctx: dict) -> HasilTool:
    return _berhasil(transaksi.ringkas_penjualan(ctx["warung_id"], *_periode(args)))


def _hitung_kebutuhan(args: dict, ctx: dict) -> HasilTool:
    # Model hanya memilih barang dan jumlah hari. Stok dan penjualan dibaca dari database.
    hari_target = _angka_positif(args["hari_target"], "hari target")
    if hari_target > 90:
        raise ValidasiGagal("hari target maksimal 90")
    produk_ids = DAFTAR_ID.validate_python(args.get("produk_ids")) or None
    barang = produk.ambil_stok(ctx["warung_id"], produk_ids)

    # 28 hari penuh sampai kemarin, karena penjualan hari ini belum selesai.
    hari_ini = datetime.now(WIB).date()
    penjualan = transaksi.ringkas_penjualan(
        ctx["warung_id"],
        (hari_ini - timedelta(days=28)).isoformat(),
        (hari_ini - timedelta(days=1)).isoformat(),
    )
    terjual = {baris["produk_id"]: baris["terjual"] for baris in penjualan}
    return _berhasil([
        {
            "produk_id": b.id, "katalog_id": b.katalog_id, "nama": b.nama, "satuan": b.satuan,
            "stok": b.stok, "stok_minimum": b.stok_minimum,
            "terjual_28_hari": terjual.get(b.id, 0),
            "jumlah_beli": hitung_kebutuhan(
                terjual.get(b.id, 0), b.stok, b.stok_minimum, hari_target),
        }
        for b in barang
    ])


def _bandingkan_agen(args: dict, ctx: dict) -> HasilTool:
    barang = DAFTAR_KEBUTUHAN.validate_python(args["barang"])
    if not barang or any(b.jumlah <= 0 for b in barang):
        raise ValidasiGagal("daftar barang harus terisi dan jumlahnya lebih dari 0")
    return _berhasil(_isi(banding.bandingkan_penyalur(ctx["warung_id"], barang)))


def _buat_draft_pesanan(args: dict, ctx: dict) -> HasilTool:
    # ItemDraft tidak punya kolom harga, jadi harga dari model otomatis terbuang.
    items = DAFTAR_DRAFT.validate_python(args["items"])
    if not items or any(i.jumlah <= 0 for i in items):
        raise ValidasiGagal("daftar barang harus terisi dan jumlahnya lebih dari 0")
    batas = [ctx["budget"]] if ctx.get("budget") is not None else []
    if args.get("budget") is not None:
        batas.append(_angka_positif(args["budget"], "budget"))
    draft = pesanan.simpan_draft_pesanan(
        ctx["warung_id"], ctx["run_id"], str(args["penyalur_id"]), items,
        min(batas) if batas else None,
    ).model_dump()
    ctx.setdefault("draft", {})[draft["pesanan_id"]] = draft
    return _berhasil(draft)


def _simpan_laporan(args: dict, ctx: dict) -> HasilTool:
    isi = str(args["isi"]).strip()
    if not isi:
        raise ValidasiGagal("isi laporan kosong")
    return _berhasil(laporan.simpan_laporan(ctx["warung_id"], ctx["run_id"], *_periode(args), isi))


# --- tool berisiko: hanya menyimpan aksi tertunda ---
# Yang menjalankannya app/persetujuan.py, setelah pemilik menekan Setujui.


def _tunda(tool: str, argumen: dict, ctx: dict) -> HasilTool:
    aksi = agen.simpan_aksi(ctx["warung_id"], ctx["run_id"], tool, argumen)
    return {"tertunda": aksi.model_dump()}


def _kirim_pesanan(args: dict, ctx: dict) -> HasilTool:
    draft = ctx.get("draft", {}).get(args["pesanan_id"])
    if draft is None:
        raise TidakDitemukan("Draft pesanan tidak ditemukan. Panggil buat_draft_pesanan dulu")
    return _tunda("kirim_pesanan", draft, ctx)


def _ubah_harga_jual(args: dict, ctx: dict) -> HasilTool:
    produk_id = str(args["produk_id"])
    harga_baru = _angka_positif(args["harga_baru"], "harga baru")
    barang = next((b for b in produk.ambil_stok(ctx["warung_id"], [produk_id])
                   if b.id == produk_id), None)
    if barang is None:
        raise TidakDitemukan("Barang tidak ditemukan")
    argumen = ArgumenUbahHarga(
        produk_id=barang.id, nama=barang.nama, harga_lama=barang.harga_jual,
        harga_baru=harga_baru, alasan=str(args["alasan"]),
    )
    return _tunda("ubah_harga_jual", argumen.model_dump(), ctx)


_TOOL = {
    "tulis_rencana": _tulis_rencana,
    "cek_stok": _cek_stok,
    "lihat_penjualan": _lihat_penjualan,
    "hitung_kebutuhan": _hitung_kebutuhan,
    "bandingkan_agen": _bandingkan_agen,
    "buat_draft_pesanan": _buat_draft_pesanan,
    "simpan_laporan": _simpan_laporan,
    "kirim_pesanan": _kirim_pesanan,
    "ubah_harga_jual": _ubah_harga_jual,
}
