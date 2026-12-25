"""Tes buat_data_seed.

Pemilik: Isam. Aturan isi datanya di docs/kontrak.md bagian 13.
"""

import re
from collections import Counter
from datetime import date

from scripts.data_seed import buat_data_seed

RESTOK = {"Telur Ayam", "Gula Pasir", "Minyak Goreng"}


def penyalur_layak(d: dict, wilayah_id: str) -> list[dict]:
    """Agen terverifikasi yang melayani satu wilayah, beserta ongkirnya."""
    ongkir = {
        w["penyalur_id"]: w["ongkir"]
        for w in d["wilayah_penyalur"]
        if w["wilayah_id"] == wilayah_id
    }
    return [
        {**p, "ongkir": ongkir[p["id"]]}
        for p in d["penyalur"]
        if p["status"] == "terverifikasi" and p["aktif"] and p["id"] in ongkir
    ]


def id_katalog(d: dict, nama: str) -> str:
    return next(k["id"] for k in d["katalog_barang"] if k["nama"] == nama)


def tawaran(d: dict, kebutuhan: dict[str, int]) -> list[dict]:
    """Total belanja (termasuk ongkir) di tiap Agen layak yang menjual semua barang."""
    harga = {(h["penyalur_id"], h["katalog_id"]): h for h in d["harga_penyalur"]}
    hasil = []
    for p in penyalur_layak(d, d["warung"]["wilayah_id"]):
        baris = [(harga.get((p["id"], id_katalog(d, n))), j) for n, j in kebutuhan.items()]
        if any(h is None for h, _ in baris):
            continue
        subtotal = sum(h["harga"] * max(j, h["minimal_order"]) for h, j in baris)
        hasil.append({
            "nama": p["nama"],
            "harga": baris[0][0]["harga"],
            "total": subtotal + p["ongkir"],
        })
    return hasil


def tawaran_telur(d: dict, jumlah: int) -> list[dict]:
    return tawaran(d, {"Telur Ayam": jumlah})


def kebutuhan_7_hari(d: dict) -> dict[str, int]:
    """Rumus tool hitung_kebutuhan: rata-rata harian x 7 + stok minimum - stok."""
    nama = {k["id"]: k["nama"] for k in d["katalog_barang"]}
    terjual = Counter()
    for i in d["item_transaksi"]:
        terjual[i["produk_id"]] += i["jumlah"]
    hasil = {}
    for p in d["produk"]:
        butuh = -(-terjual[p["id"]] * 7 // 28) + p["stok_minimum"] - p["stok"]
        if butuh > 0:
            hasil[nama[p["katalog_id"]]] = butuh
    return hasil


# --- tes wajib dari AGENTS.md ---


def test_benih_sama_data_sama():
    assert buat_data_seed(42) == buat_data_seed(42)


def test_isi_sesuai_skenario_demo():
    d = buat_data_seed(42)
    nama = {k["id"]: k["nama"] for k in d["katalog_barang"]}
    assert d["warung"]["demo"] is True
    assert len(d["produk"]) == 25
    assert all(p["warung_id"] == d["warung"]["id"] for p in d["produk"])
    assert all(p["stok"] >= 0 for p in d["produk"])
    telur = next(p for p in d["produk"] if nama[p["katalog_id"]] == "Telur Ayam")
    assert telur["stok"] < telur["stok_minimum"]  # supaya Asisten pasti menyarankan restok telur
    assert len({t["dibuat_pada"][:10] for t in d["transaksi"]}) == 28  # 4 minggu
    assert len(d["penyalur"]) == 5
    assert sum(p["status"] == "menunggu" for p in d["penyalur"]) == 1


def test_termurah_per_kg_bukan_total_termurah():
    # 30 kg telur, hanya Agen terverifikasi yang melayani wilayah warung demo
    t30 = tawaran_telur(buat_data_seed(42), jumlah=30)
    assert len(t30) == 3
    assert min(t30, key=lambda t: t["harga"]) != min(t30, key=lambda t: t["total"])


# --- tes tambahan ---


def test_id_tetap_walau_tanggal_berbeda():
    # Reset demo di hari lain tidak boleh mengganti ID, supaya sesi login tetap berlaku.
    a = buat_data_seed(42, date(2026, 12, 25))
    b = buat_data_seed(42, date(2027, 1, 19))
    for kunci in a.keys() - {"transaksi", "item_transaksi"}:
        assert a[kunci] == b[kunci], kunci


def test_transaksi_28_hari_sebelum_hari_ini():
    d = buat_data_seed(42, date(2026, 12, 25))
    tanggal = sorted({t["dibuat_pada"][:10] for t in d["transaksi"]})
    assert (tanggal[0], tanggal[-1]) == ("2026-11-27", "2026-12-24")


def test_transaksi_konsisten():
    d = buat_data_seed(42)
    total = Counter()
    for i in d["item_transaksi"]:
        assert i["jumlah"] > 0
        total[i["transaksi_id"]] += i["jumlah"] * i["harga_jual_saat_itu"]
    for t in d["transaksi"]:
        assert t["total"] == total[t["id"]] > 0
        assert t["kembalian"] == t["uang_diterima"] - t["total"] >= 0
        assert re.fullmatch(r"TRX-\d{8}-\d{4}-[A-Z0-9]{6}", t["nomor_struk"])
    assert len({t["nomor_struk"] for t in d["transaksi"]}) == len(d["transaksi"])


def test_belanja_mingguan_muat_di_budget_2_juta():
    d = buat_data_seed(42)
    butuh = kebutuhan_7_hari(d)
    assert butuh.keys() == RESTOK
    semua = tawaran(d, butuh)
    assert len(semua) == 3
    termurah = min(semua, key=lambda t: t["total"])
    assert termurah["nama"] == "Agen Maju"
    assert termurah["total"] <= 2_000_000


def test_harga_gula_dari_agen_naik():
    # Untuk skenario "Harga gula dari Agen naik, sesuaikan harga jual".
    d = buat_data_seed(42)
    gula = id_katalog(d, "Gula Pasir")
    produk = next(p for p in d["produk"] if p["katalog_id"] == gula)
    layak = {p["id"] for p in penyalur_layak(d, d["warung"]["wilayah_id"])}
    harga = [h["harga"] for h in d["harga_penyalur"]
             if h["katalog_id"] == gula and h["penyalur_id"] in layak]
    assert min(harga) > produk["harga_beli_terakhir"]


def test_wilayah_dan_akun():
    d = buat_data_seed(42)
    assert len(d["wilayah"]) == 6
    assert len(d["katalog_barang"]) == 40
    # Warung baru di wilayah mana pun harus bisa membandingkan Agen.
    assert all(len(penyalur_layak(d, w["id"])) >= 2 for w in d["wilayah"])
    assert Counter(a["peran"] for a in d["pengguna"]) == Counter(
        ["pemilik", "kasir", "penyalur", "pengelola"]
    )
    assert not any("password" in kunci for a in d["pengguna"] for kunci in a)
