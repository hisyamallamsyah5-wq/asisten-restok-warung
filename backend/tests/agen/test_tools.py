"""Tes tool agen (Tugas N1).

Fungsi data dipalsukan, jadi tes ini tidak menyentuh database maupun Gemini.

Pemilik: Naira. Lihat Kontrak bersama di dokumen rencana implementasi.
"""

import pytest
from google.genai import types

from app.agen.tools import eksekutor
from app.agen.tools.definisi import DEKLARASI_TOOL, TOOL_BERISIKO
from app.agen.tools.eksekutor import jalankan_tool
from app.agen.tools.hitung import hitung_kebutuhan
from app.errors import TidakDitemukan, ValidasiGagal
from app.schemas import AksiTertunda, ArgumenKirimPesanan, ItemPesanan, Penawaran, Produk

WARUNG = "warung-saya"
TELUR = Produk(id="p-telur", katalog_id="k-telur", nama="Telur Ayam", kategori="Sembako",
               satuan="kg", harga_jual=30000, harga_beli_terakhir=27000, stok=2, stok_minimum=5)
GULA = Produk(id="p-gula", katalog_id="k-gula", nama="Gula Pasir", kategori="Sembako",
              satuan="kg", harga_jual=17000, harga_beli_terakhir=15000, stok=50, stok_minimum=5)
HARGA_DATABASE = 28000
ONGKIR = 20000


@pytest.fixture
def ctx():
    return {"warung_id": WARUNG, "run_id": "run-1"}


@pytest.fixture
def dipanggil(monkeypatch):
    """Pasang fungsi data palsu dengan tanda tangan di docs/kontrak.md bagian 9."""
    catatan = []

    def pasang(modul, nama, fungsi):
        def palsu(*args):
            catatan.append((nama, args))
            return fungsi(*args)
        monkeypatch.setattr(modul, nama, palsu, raising=False)

    def ambil_stok(warung_id, produk_ids=None):
        return [p for p in (TELUR, GULA) if produk_ids is None or p.id in produk_ids]

    def ringkas_penjualan(warung_id, mulai, selesai):
        return [{"produk_id": "p-telur", "nama": "Telur Ayam", "terjual": 120,
                 "omzet": 3_600_000, "laba_kotor": 360_000}]

    def bandingkan_penyalur(warung_id, barang):
        return [Penawaran(penyalur_id="a-maju", nama_penyalur="Agen Maju", items=[],
                          tidak_tersedia=[], subtotal=840000, ongkir=ONGKIR, total=860000)]

    def simpan_draft_pesanan(warung_id, run_id, penyalur_id, items, budget):
        if any(i.produk_id != "p-telur" for i in items):
            raise TidakDitemukan("Barang tidak ditemukan")
        subtotal = sum(i.jumlah * HARGA_DATABASE for i in items)
        if budget is not None and subtotal + ONGKIR > budget:
            raise ValidasiGagal("total pesanan melebihi budget")
        return ArgumenKirimPesanan(
            pesanan_id="pesanan-1", penyalur_id=penyalur_id, nama_penyalur="Agen Maju",
            items=[ItemPesanan(produk_id=i.produk_id, nama="Telur Ayam", satuan="kg",
                               jumlah=i.jumlah, harga_beli=HARGA_DATABASE, alasan=i.alasan)
                   for i in items],
            subtotal=subtotal, ongkir=ONGKIR, total=subtotal + ONGKIR, budget=budget)

    def simpan_aksi(warung_id, run_id, tool, argumen):
        return AksiTertunda(id="aksi-1", run_id=run_id, tool=tool, argumen=argumen, status="menunggu")

    def dilarang(*args):
        raise AssertionError("aksi berisiko tidak boleh dijalankan dari app/agen/")

    pasang(eksekutor.produk, "ambil_stok", ambil_stok)
    pasang(eksekutor.transaksi, "ringkas_penjualan", ringkas_penjualan)
    pasang(eksekutor.banding, "bandingkan_penyalur", bandingkan_penyalur)
    pasang(eksekutor.pesanan, "simpan_draft_pesanan", simpan_draft_pesanan)
    pasang(eksekutor.laporan, "simpan_laporan", lambda *a: {"id": "laporan-1"})
    pasang(eksekutor.agen, "simpan_aksi", simpan_aksi)
    from app import email
    pasang(email, "kirim_email_pesanan", dilarang)
    pasang(eksekutor.produk, "ubah_harga_jual", dilarang)
    return catatan


def nama_fungsi(catatan):
    return [nama for nama, _ in catatan]


def draft(jumlah=30, **lain):
    return {"penyalur_id": "a-maju",
            "items": [{"produk_id": "p-telur", "jumlah": jumlah, "alasan": "sisa 2 kg"}], **lain}


# --- hitung.py ---


def test_hitung_kebutuhan_telur():
    # 120 terjual dalam 28 hari = 30 per 7 hari; + stok minimum 5 - stok 2
    assert hitung_kebutuhan(120, 2, 5, 7) == 33
    assert hitung_kebutuhan(0, 50, 5, 7) == 0      # tidak pernah negatif


def test_hitung_kebutuhan_dibulatkan_ke_atas():
    assert hitung_kebutuhan(1, 0, 0, 7) == 1       # 0,25 barang tetap dibeli 1


def test_hitung_kebutuhan_warung_baru_memakai_stok_minimum():
    assert hitung_kebutuhan(0, 1, 5, 7) == 4


# --- definisi.py ---


def test_sembilan_tool_tanpa_warung_id():
    assert [d.name for d in DEKLARASI_TOOL] == [
        "tulis_rencana", "cek_stok", "lihat_penjualan", "hitung_kebutuhan", "bandingkan_agen",
        "buat_draft_pesanan", "simpan_laporan", "kirim_pesanan", "ubah_harga_jual"]
    assert TOOL_BERISIKO == ["kirim_pesanan", "ubah_harga_jual"]
    assert all(isinstance(d, types.FunctionDeclaration) and d.description for d in DEKLARASI_TOOL)
    assert "warung_id" not in str(DEKLARASI_TOOL)


def test_draft_tidak_punya_kolom_harga():
    d = next(d for d in DEKLARASI_TOOL if d.name == "buat_draft_pesanan")
    item = d.parameters_json_schema["properties"]["items"]["items"]
    assert set(item["properties"]) == {"produk_id", "jumlah", "alasan"}


# --- eksekutor.py: tool biasa ---


def test_tulis_rencana(ctx, dipanggil):
    langkah = [{"judul": "Cek stok", "tool": "cek_stok"}]   # bentuk yang dibaca checklist frontend
    assert jalankan_tool("tulis_rencana", {"langkah": langkah}, ctx) == {
        "ok": True, "data": {"langkah": langkah}}


def test_cek_stok_semua_dan_sebagian(ctx, dipanggil):
    assert len(jalankan_tool("cek_stok", {}, ctx)["data"]) == 2
    hasil = jalankan_tool("cek_stok", {"produk_ids": ["p-telur"]}, ctx)
    assert hasil == {"ok": True, "data": [TELUR.model_dump()]}


def test_lihat_penjualan(ctx, dipanggil):
    args = {"mulai": "2026-12-01", "selesai": "2026-12-07"}
    assert jalankan_tool("lihat_penjualan", args, ctx)["data"][0]["terjual"] == 120
    assert dipanggil == [("ringkas_penjualan", (WARUNG, "2026-12-01", "2026-12-07"))]


@pytest.mark.parametrize("args", [
    {"mulai": "minggu lalu", "selesai": "2026-12-07"},
    {"mulai": "2026-12-08", "selesai": "2026-12-07"},
])
def test_periode_yang_salah_ditolak(ctx, dipanggil, args):
    assert jalankan_tool("lihat_penjualan", args, ctx)["ok"] is False
    assert dipanggil == []


def test_hitung_kebutuhan_membaca_angka_dari_database(ctx, dipanggil):
    # Angka yang disisipkan model diabaikan.
    args = {"hari_target": 7, "terjual_28_hari": 9999, "stok": 0}
    hasil = jalankan_tool("hitung_kebutuhan", args, ctx)
    assert [(b["nama"], b["jumlah_beli"]) for b in hasil["data"]] == [("Telur Ayam", 33), ("Gula Pasir", 0)]


def test_bandingkan_agen(ctx, dipanggil):
    args = {"barang": [{"katalog_id": "k-telur", "jumlah": 30}]}
    assert jalankan_tool("bandingkan_agen", args, ctx)["data"][0]["total"] == 860000


def test_simpan_laporan(ctx, dipanggil):
    args = {"mulai": "2026-12-01", "selesai": "2026-12-07", "isi": "# Laporan"}
    assert jalankan_tool("simpan_laporan", args, ctx) == {"ok": True, "data": {"id": "laporan-1"}}
    assert dipanggil[0][1] == (WARUNG, "run-1", "2026-12-01", "2026-12-07", "# Laporan")


# --- eksekutor.py: draft ---


def test_draft_memakai_harga_database(ctx, dipanggil):
    args = draft()
    args["items"][0]["harga_beli"] = 1              # harga dari model diabaikan
    hasil = jalankan_tool("buat_draft_pesanan", args, ctx)
    assert hasil["data"]["items"][0]["harga_beli"] == HARGA_DATABASE
    assert hasil["data"]["total"] == 860000


def test_draft_melebihi_budget(ctx, dipanggil):
    hasil = jalankan_tool("buat_draft_pesanan", draft(), {**ctx, "budget": 500000})
    assert hasil["ok"] is False and "melebihi budget" in hasil["error"]


def test_budget_dari_model_tidak_bisa_melonggarkan_budget_run(ctx, dipanggil):
    hasil = jalankan_tool("buat_draft_pesanan", draft(budget=9_000_000), {**ctx, "budget": 500000})
    assert "melebihi budget" in hasil["error"]
    assert jalankan_tool("buat_draft_pesanan", draft(budget=500000), ctx)["ok"] is False


def test_draft_barang_tidak_ada(ctx, dipanggil):
    args = {"penyalur_id": "a-maju", "items": [{"produk_id": "p-lain", "jumlah": 1, "alasan": "-"}]}
    hasil = jalankan_tool("buat_draft_pesanan", args, ctx)
    assert hasil["ok"] is False and "tidak ditemukan" in hasil["error"]


@pytest.mark.parametrize("jumlah", [0, -3, 1.5, "banyak"])
def test_draft_jumlah_tidak_wajar(ctx, dipanggil, jumlah):
    assert jalankan_tool("buat_draft_pesanan", draft(jumlah), ctx)["ok"] is False
    assert dipanggil == []


def test_draft_kosong_ditolak(ctx, dipanggil):
    assert jalankan_tool("buat_draft_pesanan", {"penyalur_id": "a-maju", "items": []}, ctx)["ok"] is False


# --- eksekutor.py: tool berisiko hanya ditunda ---


def test_kirim_pesanan_ditunda_dengan_isi_dari_server(ctx, dipanggil):
    isi = jalankan_tool("buat_draft_pesanan", draft(), ctx)["data"]
    hasil = jalankan_tool("kirim_pesanan", {"pesanan_id": "pesanan-1", "total": 1}, ctx)
    assert hasil["tertunda"]["status"] == "menunggu"
    assert hasil["tertunda"]["argumen"] == isi
    assert "kirim_email_pesanan" not in nama_fungsi(dipanggil)


def test_kirim_pesanan_tanpa_draft_ditolak(ctx, dipanggil):
    hasil = jalankan_tool("kirim_pesanan", {"pesanan_id": "karangan"}, ctx)
    assert hasil["ok"] is False and "tidak ditemukan" in hasil["error"]
    assert dipanggil == []


def test_ubah_harga_jual_ditunda(ctx, dipanggil):
    args = {"produk_id": "p-gula", "harga_baru": 18000, "harga_lama": 1, "alasan": "harga beli naik"}
    hasil = jalankan_tool("ubah_harga_jual", args, ctx)
    assert hasil["tertunda"]["argumen"] == {
        "produk_id": "p-gula", "nama": "Gula Pasir", "harga_lama": 17000, "harga_baru": 18000,
        "alasan": "harga beli naik"}
    assert "ubah_harga_jual" not in nama_fungsi(dipanggil)


@pytest.mark.parametrize("args", [
    {"produk_id": "p-gula", "harga_baru": 0, "alasan": "-"},
    {"produk_id": "p-lain", "harga_baru": 18000, "alasan": "-"},
])
def test_ubah_harga_jual_yang_salah_ditolak(ctx, dipanggil, args):
    assert jalankan_tool("ubah_harga_jual", args, ctx)["ok"] is False
    assert "simpan_aksi" not in nama_fungsi(dipanggil)


# --- eksekutor.py: keamanan ---


def test_tool_tidak_dikenal(ctx, dipanggil):
    assert jalankan_tool("hapus_semua", {}, ctx) == {
        "ok": False, "error": "Tool tidak dikenal: hapus_semua"}


def test_warung_id_dari_model_diabaikan(ctx, dipanggil):
    asing = {"warung_id": "warung-lain"}
    jalankan_tool("cek_stok", {**asing}, ctx)
    jalankan_tool("lihat_penjualan", {**asing, "mulai": "2026-12-01", "selesai": "2026-12-07"}, ctx)
    jalankan_tool("hitung_kebutuhan", {**asing, "hari_target": 7}, ctx)
    jalankan_tool("bandingkan_agen", {**asing, "barang": [{"katalog_id": "k-telur", "jumlah": 1}]}, ctx)
    jalankan_tool("buat_draft_pesanan", draft(**asing), ctx)
    jalankan_tool("kirim_pesanan", {**asing, "pesanan_id": "pesanan-1"}, ctx)
    jalankan_tool("ubah_harga_jual", {**asing, "produk_id": "p-gula", "harga_baru": 18000, "alasan": "-"}, ctx)
    jalankan_tool("simpan_laporan", {**asing, "mulai": "2026-12-01", "selesai": "2026-12-07", "isi": "x"}, ctx)
    assert {args[0] for _, args in dipanggil} == {WARUNG}
    assert len(dipanggil) == 10


@pytest.mark.parametrize("nama", [d.name for d in DEKLARASI_TOOL])
def test_argumen_ngawur_tidak_membuat_crash(ctx, dipanggil, nama):
    for args in (None, {}, {"items": "x", "barang": 3, "langkah": None, "produk_ids": 5}):
        hasil = jalankan_tool(nama, args, ctx)
        assert "ok" in hasil


def test_error_tak_terduga_tidak_membocorkan_rincian(ctx, dipanggil, monkeypatch):
    def rusak(*args):
        raise RuntimeError("postgresql://user:rahasia@host")
    monkeypatch.setattr(eksekutor.produk, "ambil_stok", rusak)
    hasil = jalankan_tool("cek_stok", {}, ctx)
    assert hasil["ok"] is False and "rahasia" not in hasil["error"]
