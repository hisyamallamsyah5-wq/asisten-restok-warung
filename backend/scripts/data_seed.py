"""buat_data_seed(benih): data sintetis deterministik pakai random.Random(benih) (Tugas I2).

Pemilik: Isam. Isi datanya mengikuti docs/kontrak.md bagian 13. Semua nama, telepon,
NIB, dan email di sini fiktif.
"""

import random
import string
import uuid
from datetime import date, datetime, time, timedelta, timezone

WIB = timezone(timedelta(hours=7))
JUMLAH_HARI = 28

# Urutan pertama adalah wilayah warung demo.
WILAYAH = ["Wilayah Melati", "Wilayah Kenanga", "Wilayah Anggrek",
           "Wilayah Cempaka", "Wilayah Dahlia", "Wilayah Flamboyan"]

# Barang yang dijual warung demo:
# (nama, kategori, satuan, harga Agen Maju, harga beli terakhir, harga jual,
#  stok, stok minimum, terjual per minggu)
# Hanya telur, gula, dan minyak yang perlu dibeli minggu ini. Harga beli gula sengaja
# di bawah harga Agen sekarang, untuk skenario "harga gula dari Agen naik".
BARANG_WARUNG = [
    ("Telur Ayam", "Sembako", "kg", 28000, 28000, 31000, 2, 5, 30),
    ("Gula Pasir", "Sembako", "kg", 17000, 16000, 18000, 3, 5, 10),
    ("Minyak Goreng", "Sembako", "liter", 17500, 17500, 20000, 4, 6, 12),
    ("Beras Medium", "Sembako", "kg", 13500, 13500, 15000, 70, 15, 40),
    ("Tepung Terigu", "Sembako", "kg", 11000, 11000, 13000, 16, 4, 6),
    ("Garam Halus", "Bumbu", "bungkus", 3000, 3000, 4000, 20, 5, 4),
    ("Kecap Manis", "Bumbu", "botol", 11000, 11000, 13500, 12, 3, 3),
    ("Saus Sambal", "Bumbu", "botol", 9500, 9500, 12000, 14, 3, 2),
    ("Penyedap Rasa", "Bumbu", "sachet", 450, 450, 1000, 90, 20, 35),
    ("Santan Instan", "Bumbu", "bungkus", 3500, 3500, 5000, 24, 6, 8),
    ("Mi Instan Goreng", "Makanan", "bungkus", 2900, 2900, 3500, 120, 24, 60),
    ("Mi Instan Kuah", "Makanan", "bungkus", 2800, 2800, 3500, 100, 24, 45),
    ("Biskuit Kelapa", "Makanan", "bungkus", 7500, 7500, 9500, 18, 4, 5),
    ("Keripik Singkong", "Makanan", "bungkus", 4500, 4500, 6000, 22, 5, 7),
    ("Sarden Kaleng", "Makanan", "kaleng", 10500, 10500, 13500, 26, 3, 1),
    ("Kopi Sachet", "Minuman", "sachet", 1400, 1400, 2000, 150, 30, 70),
    ("Teh Celup", "Minuman", "kotak", 6500, 6500, 8500, 14, 3, 4),
    ("Susu Kental Manis", "Minuman", "kaleng", 11500, 11500, 14000, 16, 4, 6),
    ("Air Mineral Botol", "Minuman", "botol", 2500, 2500, 4000, 72, 12, 36),
    ("Teh Botol", "Minuman", "botol", 3500, 3500, 5000, 48, 12, 24),
    ("Sabun Mandi", "Kebersihan", "batang", 3800, 3800, 5000, 20, 5, 6),
    ("Sampo Sachet", "Kebersihan", "sachet", 850, 850, 1500, 80, 15, 28),
    ("Deterjen Bubuk", "Kebersihan", "bungkus", 9500, 9500, 12000, 18, 4, 7),
    ("Pasta Gigi", "Kebersihan", "tube", 9000, 9000, 12000, 15, 3, 2),
    ("Lilin", "Rumah Tangga", "bungkus", 8000, 8000, 11000, 24, 2, 0),   # tidak laku
]

# Barang katalog lain yang belum dijual warung demo: (nama, kategori, satuan, harga Agen Maju)
BARANG_LAIN = [
    ("Beras Premium", "Sembako", "kg", 15500),
    ("Kacang Hijau", "Sembako", "kg", 23000),
    ("Kacang Tanah", "Sembako", "kg", 27000),
    ("Bawang Merah", "Bumbu", "kg", 36000),
    ("Bawang Putih", "Bumbu", "kg", 38000),
    ("Merica Bubuk", "Bumbu", "sachet", 900),
    ("Margarin", "Bumbu", "bungkus", 7000),
    ("Bihun Kering", "Makanan", "bungkus", 5500),
    ("Kerupuk Udang", "Makanan", "bungkus", 8500),
    ("Wafer Cokelat", "Makanan", "bungkus", 1700),
    ("Sirup Jeruk", "Minuman", "botol", 17000),
    ("Minuman Serbuk Jeruk", "Minuman", "sachet", 1100),
    ("Sabun Cuci Piring", "Kebersihan", "bungkus", 4500),
    ("Tisu Gulung", "Rumah Tangga", "gulung", 3200),
    ("Korek Api Gas", "Rumah Tangga", "buah", 2300),
]

# Telur Agen Jaya paling murah per kg, tapi ongkirnya membuat totalnya kalah dari Agen Maju.
# Agen Makmur lebih murah lagi, tapi tidak melayani wilayah warung demo.
# "persen" = harga barang lain dibanding Agen Maju. "ongkir" = nomor wilayah -> ongkir.
PENYALUR = [
    {"nama": "Agen Maju", "status": "terverifikasi", "telur": 28000, "persen": 100,
     "minimal_order": 5, "ongkir": {0: 20000, 1: 25000, 2: 30000}, "tidak_jual": set()},
    {"nama": "Agen Jaya", "status": "terverifikasi", "telur": 27500, "persen": 98,
     "minimal_order": 10, "ongkir": {0: 60000, 1: 55000, 2: 50000, 3: 45000, 4: 40000, 5: 40000},
     "tidak_jual": {"Bawang Merah", "Bawang Putih", "Lilin"}},
    {"nama": "Agen Sentosa", "status": "terverifikasi", "telur": 28500, "persen": 102,
     "minimal_order": 5, "ongkir": {0: 25000, 3: 20000, 4: 25000, 5: 30000},
     "tidak_jual": {"Beras Premium", "Sarden Kaleng", "Sirup Jeruk", "Tisu Gulung"}},
    {"nama": "Agen Makmur", "status": "terverifikasi", "telur": 27000, "persen": 96,
     "minimal_order": 10, "ongkir": {1: 30000, 2: 25000, 3: 20000, 4: 20000, 5: 25000},
     "tidak_jual": {"Kerupuk Udang", "Santan Instan"}},
    {"nama": "Agen Rejeki", "status": "menunggu", "telur": 29000, "persen": 103,
     "minimal_order": 5, "ongkir": {0: 15000, 1: 20000}, "tidak_jual": {"Kacang Hijau"}},
]


def _uuid(acak: random.Random) -> str:
    return str(uuid.UUID(int=acak.getrandbits(128), version=4))


def _iso_utc(waktu: datetime) -> str:
    return waktu.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _harga(dasar: int, persen: int) -> int:
    """Harga dasar x persen, dibulatkan ke Rp50 terdekat (integer saja)."""
    return (dasar * persen + 2500) // 5000 * 50


def buat_data_seed(benih: int, hari_ini: date | None = None) -> dict:
    """Data demo: benih dan hari yang sama selalu menghasilkan data yang sama persis.

    Transaksi mencakup 28 hari yang berakhir kemarin (WIB), jadi omzet "hari ini" mulai
    dari nol. Semua ID selain transaksi hanya bergantung pada benih, bukan tanggal.
    """
    acak = random.Random(benih)
    hari_ini = hari_ini or datetime.now(WIB).date()

    # Data tetap harus dibuat sebelum transaksi, supaya ID-nya tidak ikut berubah.
    wilayah = [{"id": _uuid(acak), "nama": nama} for nama in WILAYAH]

    semua_barang = [b[:4] for b in BARANG_WARUNG] + BARANG_LAIN
    katalog = [
        {"id": _uuid(acak), "nama": nama, "kategori": kategori, "satuan": satuan, "aktif": True}
        for nama, kategori, satuan, _ in semua_barang
    ]

    warung = {
        "id": _uuid(acak), "nama": "Warung Berkah", "wilayah_id": wilayah[0]["id"],
        "alamat": "Jl. Contoh No. 1, Wilayah Melati", "aktif": True, "demo": True,
    }

    produk = [
        {"id": _uuid(acak), "warung_id": warung["id"], "katalog_id": k["id"],
         "harga_jual": jual, "harga_beli_terakhir": beli, "stok": stok,
         "stok_minimum": minimum, "aktif": True}
        for k, (_, _, _, _, beli, jual, stok, minimum, _) in zip(katalog, BARANG_WARUNG)
    ]

    penyalur, wilayah_penyalur, harga_penyalur = [], [], []
    for nomor, p in enumerate(PENYALUR, start=1):
        penyalur_id = _uuid(acak)
        penyalur.append({
            "id": penyalur_id, "nama": p["nama"], "telepon": f"0000-0000-{nomor:04d}",
            "email": f"{p['nama'].lower().replace(' ', '')}@example.com",
            "nib": f"{nomor:013d}", "alamat": f"Jl. Gudang Contoh No. {nomor}",
            "status": p["status"], "alasan_tolak": None, "aktif": True, "demo": True,
        })
        wilayah_penyalur += [
            {"penyalur_id": penyalur_id, "wilayah_id": wilayah[i]["id"], "ongkir": ongkir}
            for i, ongkir in p["ongkir"].items()
        ]
        harga_penyalur += [
            {"penyalur_id": penyalur_id, "katalog_id": k["id"],
             "harga": p["telur"] if nama == "Telur Ayam" else _harga(dasar, p["persen"]),
             "minimal_order": p["minimal_order"]}
            for k, (nama, _, _, dasar) in zip(katalog, semua_barang)
            if nama not in p["tidak_jual"]
        ]

    # Password tidak ada di sini, diisi scripts/seed.py dari environment variable.
    pengguna = [
        {"id": _uuid(acak), "email": email, "peran": peran,
         "warung_id": warung_id, "penyalur_id": penyalur_id}
        for email, peran, warung_id, penyalur_id in [
            ("pemilik@example.com", "pemilik", warung["id"], None),
            ("kasir@example.com", "kasir", warung["id"], None),
            ("agen@example.com", "penyalur", None, penyalur[0]["id"]),
            ("pengelola@example.com", "pengelola", None, None),
        ]
    ]

    transaksi, item_transaksi = _buat_transaksi(acak, warung["id"], produk, hari_ini)

    return {
        "wilayah": wilayah, "katalog_barang": katalog, "warung": warung, "produk": produk,
        "transaksi": transaksi, "item_transaksi": item_transaksi, "penyalur": penyalur,
        "wilayah_penyalur": wilayah_penyalur, "harga_penyalur": harga_penyalur,
        "pengguna": pengguna,
    }


def _buat_transaksi(
    acak: random.Random, warung_id: str, produk: list[dict], hari_ini: date
) -> tuple[list[dict], list[dict]]:
    hari = [hari_ini - timedelta(days=n) for n in range(JUMLAH_HARI, 0, -1)]
    bobot = [3 if h.weekday() >= 5 else 2 for h in hari]   # akhir pekan lebih ramai

    # Bagi penjualan 4 minggu ke hari-hari, lalu pecah jadi pembelian kecil 1-3 satuan.
    # Dengan begitu rata-rata mingguan tiap barang tepat sesuai tabel BARANG_WARUNG.
    belanja: dict[date, list[tuple[int, int]]] = {h: [] for h in hari}
    for i, barang in enumerate(BARANG_WARUNG):
        terjual = acak.choices(hari, bobot, k=barang[-1] * JUMLAH_HARI // 7)
        for h in hari:
            sisa = terjual.count(h)
            while sisa:
                jumlah = min(sisa, acak.randint(1, 3))
                belanja[h].append((i, jumlah))
                sisa -= jumlah

    transaksi, item_transaksi = [], []
    for h in hari:
        baris = belanja[h]
        acak.shuffle(baris)
        keranjang = []
        while baris:
            isi: dict[int, int] = {}
            for _ in range(min(len(baris), acak.choices([1, 2, 3, 4], [4, 3, 2, 1])[0])):
                i, jumlah = baris.pop()
                isi[i] = isi.get(i, 0) + jumlah
            keranjang.append(isi)

        # Warung buka 07.00-21.00 WIB, jadi tanggal UTC dan WIB selalu sama.
        detik = sorted(acak.sample(range(14 * 3600), len(keranjang)))
        for urutan, (isi, d) in enumerate(zip(keranjang, detik), start=1):
            total = sum(produk[i]["harga_jual"] * n for i, n in isi.items())
            tunai = acak.random() < 0.75
            pecahan = acak.choice([5000, 10000, 50000]) if tunai else 1
            uang = -(-total // pecahan) * pecahan
            akhiran = "".join(acak.choices(string.ascii_uppercase + string.digits, k=6))
            transaksi_id = _uuid(acak)
            transaksi.append({
                "id": transaksi_id, "warung_id": warung_id,
                "nomor_struk": f"TRX-{h:%Y%m%d}-{urutan:04d}-{akhiran}",
                "metode": "tunai" if tunai else "non_tunai",
                "total": total, "uang_diterima": uang, "kembalian": uang - total,
                "dibuat_pada": _iso_utc(datetime.combine(h, time(7), WIB) + timedelta(seconds=d)),
            })
            item_transaksi += [
                {"id": _uuid(acak), "transaksi_id": transaksi_id, "produk_id": produk[i]["id"],
                 "nama_saat_itu": BARANG_WARUNG[i][0], "jumlah": n,
                 "harga_jual_saat_itu": produk[i]["harga_jual"],
                 "harga_beli_saat_itu": produk[i]["harga_beli_terakhir"]}
                for i, n in isi.items()
            ]
    return transaksi, item_transaksi
