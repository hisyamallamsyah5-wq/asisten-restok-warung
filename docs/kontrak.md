# Kontrak Bersama

Kontrak ini disepakati sebelum ada yang menulis fitur. Kalau ada yang perlu diubah, ubah dokumen ini dulu, lalu kabari yang lain (lihat `CONTRIBUTING.md` bagian 7). Kontrak ini yang membuat empat orang bisa bekerja paralel tanpa saling menunggu.

Salinannya ada di project tim. Kalau salah satu berubah, perbarui keduanya.

**Riwayat revisi**

- 22 Des 2026: frontend Next.js, backend Python (FastAPI), database Supabase Postgres.
- 23 Des 2026: peran kasir dan pemilik, lalu *multi-tenant* (banyak warung, dipisah `warung_id`).
- 23 Des 2026 (malam): empat peran. Ditambah **Agen (penyalur)** yang mengisi harga, dan **pengelola** (tim kita). Tabel `supplier` dan `harga_supplier` diganti direktori Agen dan katalog barang bersama.
- 24 Des 2026: usul Haykal, Agen boleh mengunggah Excel miliknya sendiri tanpa template (lapis 3). AI mengenali kolomnya, Agen memastikan. Template jadi pilihan.

---

## 0. Istilah (baca dulu)

Kata "agen" punya dua arti, jadi namanya dipisah:

| Yang dimaksud | Di layar dan proposal | Di kode, tabel, dan URL API |
|---|---|---|
| AI yang membantu pemilik warung | **Asisten** | `agen` (`app/agen/`, `run_agen`, `/api/agen/run`) |
| Pedagang besar tempat warung belanja stok | **Agen** | `penyalur` (tabel `penyalur`, peran `penyalur`, `/api/penyalur`) |
| Tim kita sebagai pengurus platform | **Pengelola** | `pengelola` |
| Pemilik warung atau grosiran | **Pemilik** | `pemilik` |

URL halaman untuk Agen adalah `/agen`, karena URL halaman terlihat pengguna.

Rantai distribusinya: pabrik → **Agen** → **warung/grosiran** → warga. Pabrik tidak masuk aplikasi.

## 1. Aturan global

- Semua data adalah data sintetis. Tidak ada data pelanggan, warung, atau Agen asli di database. Pendaftaran terbuka untuk siapa saja, jadi halaman daftar menampilkan peringatan: "Versi demo lomba. Jangan masukkan data asli." Buku panduan lomba hanya membolehkan data nyata kalau ada persetujuan tertulis dari pemilik datanya.
- **Pelanggan utama tetap satu: pemilik warung.** Agen dan pengelola ada supaya Asisten punya data harga yang bisa dipercaya.
- **Multi-tenant:** `warung_id` dan `penyalur_id` selalu diambil dari sesi login. Keduanya tidak pernah diterima dari body, query string, atau argumen tool AI sebagai penentu "ini data siapa".
- **AI tidak menentukan angka.** Harga, ongkir, stok, dan total selalu dibaca atau dihitung kode dari database atau sel Excel.
- Repo publik. Kunci API hanya di environment variable. Commit `frontend/.env.example` dan `backend/.env.example`, jangan commit `frontend/.env.local` atau `backend/.env`.
- Semua teks di layar memakai Bahasa Indonesia.
- Format uang `Rp1.850.000` lewat `formatRupiah(n)` (frontend) / `format_rupiah(n)` (backend).
- Waktu ditampilkan dalam WIB (Asia/Jakarta).
- Tool berisiko hanya dua: `kirim_pesanan` dan `ubah_harga_jual`.
- Asisten maksimal 12 langkah per run.
- Hak akses selalu dicek di server, bukan hanya disembunyikan di tampilan.
- Fitur dibekukan 3 Januari 2027. Kumpul karya 6 Januari 2027 23.59 WIB. Link harus tetap hidup sampai 19 Januari 2027.
- Kerja di branch stack masing-masing (`frontend`, `backend`, `agen`), merge ke `main` lewat pull request yang dicek satu orang lain, paling lambat setiap 2 hari.

### Tiga lapis pengerjaan

Lapis berikutnya baru dimulai setelah lapis sebelumnya lulus tes. Kalau waktu habis, potong dari bawah.

| Lapis | Isi | Kalau tidak selesai |
|---|---|---|
| **1. Wajib** | Login, daftar warung, isolasi data, katalog (dari seed), kasir + struk, Agen demo (dari seed), Asisten membandingkan Agen, gerbang persetujuan, laporan | Tidak boleh tidak selesai |
| **2. Berikutnya** | Agen mendaftar, mengisi profil, wilayah, dan harga lewat form. Pengelola memverifikasi Agen dan mengelola katalog | Sembunyikan tautan `/daftar/agen`. Agen demo dari seed tetap dipakai |
| **3. Kalau sempat** | Upload Excel milik Agen sendiri (AI mengenali kolom dan mencocokkan nama barang), akun kasir baru, menonaktifkan akun, peringatan harga janggal | Tulis di proposal sebagai rencana pengembangan |

**Titik cek:** 28 Des (backend lapis 1), 31 Des (halaman Asisten dan backend lapis 2), 2 Jan siang (halaman lapis 2 dan semua lapis 3). Yang belum lulus di titik cek terakhir dipotong, bukan dikebut.

## 2. Fokus review

Sembilan hal yang paling mungkin merusak demo. Setiap baris punya tes di tugas pemiliknya.

| # | Kasus | Hasil yang benar | Tes |
|---|---|---|---|
| 1 | Dua transaksi membeli stok terakhir hampir bersamaan | Stok tidak minus, transaksi kedua ditolak "Stok tidak cukup" | S2 |
| 2 | Tombol Setujui ditekan dua kali | Email ke Agen hanya terkirim sekali | S4 |
| 3 | Gemini error, timeout, atau memanggil tool yang tidak ada | Run berstatus `gagal` dengan pesan jelas, aplikasi tidak crash | N2 |
| 4 | Draft (termasuk ongkir) melebihi budget atau berisi barang yang tidak ada | Tool menolak dan mengirim error ke otak, draft tidak disimpan | N1 |
| 5 | Jumlah diubah jadi 0 atau negatif di kartu persetujuan | Ditolak dengan pesan validasi, aksi tetap `menunggu` | S4 |
| 6 | Pemilik warung B membuka atau mengubah data warung A lewat ID | 404, data warung A tidak berubah | S5a, S6 (`tests/test_isolasi.py`) |
| 7 | Reset data demo ditekan | Hanya data demo yang kembali ke awal, warung dan Agen lain utuh | S5b |
| 8 | Agen belum diverifikasi, ditolak, atau dinonaktifkan | Tidak pernah muncul di perbandingan maupun pesanan | S3, S6c |
| 9 | AI salah mengenali kolom, salah mencocokkan nama, atau mengarang ID katalog saat upload Excel | Agen bisa mengganti kolom, ID di luar katalog dibuang, angka selalu dari sel, tidak ada yang tersimpan sebelum Agen menekan Simpan | S6d, N4 |

## 3. Siapa memegang folder apa

- `frontend/`: Haykal.
- `backend/app/` (kecuali `agen/` dan `db/agen.py`): Syahla.
- `backend/app/agen/` dan `backend/app/db/agen.py`: Naira.
- `backend/scripts/data_seed.py`, `seed.py`, `migrations/001_skema.sql`: Isam (bersama Syahla).
- Tugas S6 di `backend/app/` (barang, katalog, Agen, pengelola, unggahan, akun kasir): Isam, direview Syahla.

## 4. Arsitektur

```
Browser (HP / tablet / laptop)
   │  hanya ke domain frontend
   ▼
Next.js di Vercel ── rewrites /api/* ──► FastAPI (backend Python)
   /kasir /admin   (warung)                ├─ Login + daftar (sesi berisi peran dan pemilik data)
   /agen           (Agen)                  ├─ API kasir dan warung
   /pengelola      (tim kita)              ├─ API Agen: profil, harga, unggah Excel ──► Gemini (kenali kolom, cocokkan nama)
                                           ├─ API pengelola: verifikasi, katalog
                                           ├─ Asisten (runner) ──► Gemini API
                                           ├─ Gerbang persetujuan ──► Resend (email pesanan)
                                           └─ SQLAlchemy + psycopg ──► Supabase Postgres
```

- Browser memanggil path relatif `/api/...`. `next.config.ts` meneruskannya ke `BACKEND_URL`.
- Satu deploy dan satu database untuk semua. Yang memisahkan data adalah kolom `warung_id` dan `penyalur_id`.
- Tool berisiko disimpan sebagai aksi tertunda dan baru dijalankan oleh endpoint persetujuan.
- Excel diproses **sekali saat Agen upload**, hasilnya disimpan ke `harga_penyalur`. Asisten warung hanya membaca tabel itu.

## 5. Aturan data (Supabase Postgres)

- Backend Python terhubung langsung ke Postgres Supabase lewat connection string (SQLAlchemy + psycopg). Connection string diambil dari tombol **Connect** di dasbor Supabase, pilih **Session pooler** (bisa lewat IPv4). Library `supabase-py` tidak dipakai, supaya query dan transaksi ditulis biasa.
- Row Level Security (RLS) dinyalakan di semua tabel tanpa policy, jadi tabel tidak bisa dibaca lewat API publik Supabase. Backend tetap bisa membaca karena masuk sebagai user `postgres`, pemilik tabel. Artinya RLS **tidak** memisahkan data antarwarung: pemisahan dilakukan kode backend (lihat *Isolasi data*).
- Uang disimpan sebagai `integer` Rupiah bulat, bukan desimal.
- ID memakai `uuid` dengan default `gen_random_uuid()`.
- Kolom JSON memakai `jsonb`: `pesanan_penyalur.items`, `unggahan_harga.isi_mentah`, `unggahan_harga.pemetaan`, `unggahan_harga.baris`, `aksi_tertunda.argumen`, `langkah_agen.input`, `langkah_agen.output`, `run_agen.riwayat`. Kolom `riwayat` menyimpan percakapan Gemini, dan inilah yang membuat run bisa dilanjutkan setelah persetujuan.
- Waktu disimpan sebagai `timestamptz`. API mengirim ISO 8601 berakhiran `Z`. Frontend menampilkannya dalam WIB.
- Semua fungsi backend sinkron (`def`, bukan `async def`).
- Struk memakai `nomor_struk text` (unik di seluruh aplikasi), format `TRX-YYYYMMDD-0001-K7Q2MX`. Bagian `0001` adalah urutan per warung per hari (WIB). Enam karakter terakhir diacak dengan modul `secrets` (huruf besar dan angka), supaya nomor antarwarung tidak bentrok dan struk warung lain tidak bisa ditebak dengan menaikkan angka. Urutannya dari tabel `penomoran_struk`:
  ```sql
  INSERT INTO penomoran_struk (warung_id, tanggal, terakhir) VALUES (:warung_id, :tanggal, 1)
  ON CONFLICT (warung_id, tanggal) DO UPDATE SET terakhir = penomoran_struk.terakhir + 1
  RETURNING terakhir;
  ```
  dijalankan di dalam transaksi yang sama dengan penjualan.

### Tabel (17)

**Bersama** (dibaca banyak pihak, bukan milik warung tertentu)

| Tabel | Kolom penting |
|---|---|
| `wilayah` | id, nama (daftar tetap dari seed, nama fiktif) |
| `katalog_barang` | id, nama (unik), kategori, satuan, aktif (default true) |
| `pengguna` | id, email (unik, disimpan huruf kecil), hash_password, peran (`pengelola` / `penyalur` / `pemilik` / `kasir`), warung_id (boleh kosong), penyalur_id (boleh kosong) |

**Milik Agen**

| Tabel | Kolom penting |
|---|---|
| `penyalur` | id, nama, telepon, email, nib, alamat, status (`menunggu` / `terverifikasi` / `ditolak`), alasan_tolak, aktif (default true), demo (default false), dibuat_pada |
| `wilayah_penyalur` | penyalur_id, wilayah_id, ongkir (primary key: penyalur_id + wilayah_id) |
| `harga_penyalur` | penyalur_id, katalog_id, harga, minimal_order, diperbarui_pada (primary key: penyalur_id + katalog_id) |
| `unggahan_harga` | id, penyalur_id, nama_berkas, status (`pratinjau` / `disimpan`), isi_mentah (jsonb, isi sel), pemetaan (jsonb, boleh kosong), baris (jsonb), dibuat_pada |

**Milik warung**

| Tabel | Kolom penting |
|---|---|
| `warung` | id, nama, wilayah_id, alamat, aktif (default true), demo (default false), dibuat_pada |
| `produk` | id, **warung_id**, katalog_id, harga_jual, harga_beli_terakhir, stok, stok_minimum, aktif (default true). Unik: warung_id + katalog_id |
| `transaksi` | id, **warung_id**, nomor_struk, metode (`tunai` / `non_tunai`), total, uang_diterima, kembalian, dibuat_pada |
| `item_transaksi` | id, transaksi_id, produk_id, nama_saat_itu, jumlah, harga_jual_saat_itu, harga_beli_saat_itu |
| `penomoran_struk` | **warung_id**, tanggal, terakhir (primary key: warung_id + tanggal) |
| `pesanan_penyalur` | id, **warung_id**, run_id, penyalur_id, items (jsonb), subtotal, ongkir, total, status (`draft` / `dikirim` / `diterima` / `ditolak`), dibuat_pada |
| `laporan` | id, **warung_id**, run_id, periode_mulai, periode_selesai, isi (markdown), dibuat_pada |
| `run_agen` | id, **warung_id**, perintah, status, riwayat (jsonb), dibuat_pada |
| `langkah_agen` | run_id, urutan, jenis, tool, input (jsonb), output (jsonb), teks, dibuat_pada |
| `aksi_tertunda` | id, **warung_id**, run_id, tool, argumen (jsonb), status (`menunggu` / `disetujui` / `ditolak`), alasan_tolak, diputuskan_pada |

Aturan tabel:

- `pengguna` punya `CHECK`: `kasir` dan `pemilik` wajib punya `warung_id` saja, `penyalur` wajib punya `penyalur_id` saja, `pengelola` tidak punya keduanya. Satu akun satu peran.
- Laba kotor = `harga_jual_saat_itu − harga_beli_saat_itu`. Harga dan nama disalin ke `item_transaksi` saat bayar, supaya laporan dan struk lama tidak berubah.
- Barang yang dihapus cukup `aktif = false`, karena masih dirujuk transaksi lama. Menambah barang yang pernah dihapus akan mengaktifkan lagi baris lamanya.
- Nama, kategori, dan satuan barang diambil dari `katalog_barang`. Satuan barang katalog tidak boleh diganti setelah dibuat (harga semua Agen dan stok semua warung bergantung padanya). Kalau satuannya beda, buat barang katalog baru.

### Katalog barang bersama

Warung memilih barang dari katalog, dan Agen mengisi harga untuk barang katalog. Karena `katalog_id` sama, harga antar-Agen bisa dibandingkan dengan pasti, bukan ditebak dari kemiripan nama. Semua harga, stok, dan minimal order memakai satuan katalog (misalnya telur per kg). Hanya pengelola yang boleh mengubah katalog.

### Agen mana yang boleh direkomendasikan

Semua syarat ini dicek di satu query, dipakai Asisten maupun halaman pemilik:

```sql
penyalur.status = 'terverifikasi' AND penyalur.aktif
AND wilayah_penyalur.wilayah_id = <wilayah warung di sesi>
```

- Mengganti `nama` atau `nib` mengembalikan status ke `menunggu`. Mengganti harga, ongkir, telepon, email, atau alamat tidak.
- Urutan hasil: yang menyediakan barang paling lengkap dulu, lalu **total termurah** (harga × jumlah + ongkir). Posisi tidak pernah bisa dibeli.
- Kalau jumlah di bawah minimal order Agen, jumlah pesan dinaikkan ke minimal order dan ditandai.

### Isolasi data

Semua kolom `warung_id` di tabel milik warung dan `penyalur_id` di tabel milik Agen bertipe `uuid NOT NULL REFERENCES ...` dan diberi index. Dua tabel anak tidak punya `warung_id` sendiri dan selalu dibaca lewat induknya: `item_transaksi` (induk `transaksi`) dan `langkah_agen` (induk `run_agen`).

1. `warung_id` dan `penyalur_id` hanya berasal dari sesi (`Sesi`, bagian 8).
2. Fungsi `app/db/` untuk data warung menerima `warung_id` sebagai **argumen pertama**, dan fungsi untuk data Agen menerima `penyalur_id`. Pengecualian: fungsi daftar dan login (belum ada sesi), `ambil_struk` (publik), data bersama, dan fungsi pengelola di `app/db/pengelola.py`.
3. Baca, ubah, dan nonaktifkan selalu memakai `WHERE warung_id = :warung_id` (atau `penyalur_id`), termasuk yang sudah punya `id`:
   ```sql
   SELECT ... FROM laporan WHERE id = :id AND warung_id = :warung_id;
   ```
4. Data milik pihak lain diperlakukan seperti tidak ada: **404**, bukan 403, supaya keberadaannya tidak bocor.
5. ID yang dikirim browser atau AI (`produk_id`, `run_id`, `penyalur_id` tujuan pesanan) wajib dicek sebelum dipakai menulis: barang harus milik warung itu, dan Agen harus lolos syarat rekomendasi di atas.
6. Asisten menerima `warung_id` lewat `ctx`, bukan lewat parameter tool. Gemini tidak pernah melihat atau memilih `warung_id`.
7. Agen tidak bisa melihat harga Agen lain. Pengelola tidak punya endpoint untuk omzet, stok, transaksi, laporan, atau percakapan Asisten milik warung.

### Stok aman

Di `buat_transaksi`, dalam **satu** transaksi database:

1. Gabungkan item dengan produk yang sama.
2. Untuk tiap item:
   ```sql
   UPDATE produk SET stok = stok - :jumlah
   WHERE id = :id AND warung_id = :warung_id AND aktif AND stok >= :jumlah;
   ```
   Kalau baris yang berubah 0: rollback, lalu lempar `StokTidakCukup(nama)`, atau `ValidasiGagal` kalau barangnya tidak ada di warung ini.
3. Postgres mengunci baris yang di-update sampai commit, jadi dua transaksi yang berebut stok terakhir tidak bisa lolos dua-duanya.

### Kunci persetujuan

```sql
UPDATE aksi_tertunda SET status = 'disetujui', diputuskan_pada = now()
WHERE id = :id AND warung_id = :warung_id AND status = 'menunggu';
```

Kalau baris yang berubah 0: lempar `SudahDiputuskan`. Sebelumnya `ambil_aksi(warung_id, aksi_id)` sudah melempar `TidakDitemukan` untuk aksi milik warung lain.

### Unggah harga dari Excel (lapis 3)

```
Agen upload .xlsx miliknya sendiri → kode membaca isi sel → AI menebak kolom
   → Agen bisa mengganti kolom → kode mengambil angka dari kolom itu
   → nama yang persis sama dicocokkan kode, sisanya dicocokkan AI
   → pratinjau → Agen memperbaiki dan menekan Simpan → harga_penyalur
```

**Berkas yang diterima**

- `.xlsx`, sheet pertama, satu tabel. Maksimal 1 MB, 200 baris data, dan 20 kolom. Judul kolom harus ada di 10 baris pertama, dan boleh didahului baris nama toko atau tanggal.
- Kolom wajib: nama barang dan harga. Kolom satuan dan minimal order boleh tidak ada.
- Template tetap disediakan sebagai pilihan (`nama_barang`, `satuan`, `harga`, `minimal_order`, ditambah sheet `Katalog` sebagai contekan). Kalau judul kolomnya persis template, kode langsung mengenalinya tanpa AI.
- Belum didukung: PDF, foto, beberapa tabel dalam satu sheet, dan harga bertingkat (beda harga menurut jumlah).

**Mengenali kolom**

- AI (`kenali_kolom`) menerima 10 baris pertama dan hanya mengembalikan **nomor** baris judul dan **nomor** kolom. Isi sel yang berupa angka diganti `<angka>` sebelum dikirim, jadi AI tidak pernah melihat atau menyalin harga.
- Nomor di luar jangkauan, atau kolom yang sama untuk nama dan harga, dianggap gagal.
- Kalau AI ragu, gagal, atau Gemini error: `pemetaan` bernilai `null`, `baris` kosong, dan Agen memilih kolomnya sendiri. Unggahan tidak gagal.
- Layar selalu menampilkan kolom yang dipilih, terutama harga, supaya kesalahan seperti "Harga Beli" terbaca sebagai "Harga Jual" terlihat.
- Mengganti kolom menghitung ulang `baris` dari `isi_mentah`. Pencocokan nama oleh AI hanya diulang kalau kolom nama berubah.

**Membaca angka (kode, bukan AI)**

- Harga yang diterima: sel angka bulat positif, atau teks berpola Rupiah seperti `28000`, `28.000`, `Rp28.000`, dan `Rp 28.000`. Selain itu (`28,5`, `28rb`, `±28000`, kosong) baris berstatus `salah`. Kode tidak menebak.
- Minimal order kosong atau kolomnya tidak ada → 1.
- Satuan beda dari katalog (misalnya dus, padahal katalog pcs) → `salah`. Isi per dus tidak ditebak. Beda huruf besar dan spasi diabaikan.
- Kolom satuan tidak ada → `perlu_dicek` dengan pesan "Pastikan harga ini per kg" (memakai satuan katalog).

**Mencocokkan nama barang**

- AI (`cocokkan_nama`) hanya menerima daftar nama dan katalog, lalu mengembalikan `katalog_id` atau `null`. ID yang tidak ada di katalog dibuang.
- Hasil dari AI selalu berstatus `perlu_dicek`, bukan `cocok`, sampai Agen menyimpannya.
- Isi sel adalah data, bukan perintah untuk AI.
- Kalau Gemini error, baris tetap muncul dengan `katalog_id: null`, dan Agen memilih barangnya sendiri.

**Menyimpan**

- Browser hanya mengirim pilihan `katalog_id` per baris. Harga diambil dari `unggahan_harga.baris` yang tersimpan di server. Baris `salah` tidak bisa disimpan.
- Simpan menambah atau menimpa harga barang yang ada di file. Barang lain tidak dihapus.

## 6. Tipe bersama

Sumber utama: `backend/app/schemas.py`. `frontend/src/lib/types.ts` adalah salinannya dengan nama field sama persis (snake_case). Field kosong dikirim sebagai `null`.

```python
# backend/app/schemas.py
from typing import Any, Literal
from pydantic import BaseModel

StatusRun = Literal['berjalan', 'menunggu_persetujuan', 'selesai', 'gagal']
JenisLangkah = Literal['rencana', 'tool', 'jawaban', 'persetujuan', 'error']
NamaToolBerisiko = Literal['kirim_pesanan', 'ubah_harga_jual']
Peran = Literal['pengelola', 'penyalur', 'pemilik', 'kasir']
StatusPenyalur = Literal['menunggu', 'terverifikasi', 'ditolak']
StatusBaris = Literal['cocok', 'perlu_dicek', 'salah']

class Sesi(BaseModel):
    email: str
    peran: Peran
    warung_id: str | None = None      # terisi untuk pemilik dan kasir
    nama_warung: str | None = None
    penyalur_id: str | None = None    # terisi untuk penyalur (Agen)
    nama_penyalur: str | None = None
    demo: bool = False                # true hanya untuk warung demo

# --- bersama ---
class Wilayah(BaseModel):
    id: str
    nama: str

class KatalogIsi(BaseModel):
    nama: str
    kategori: str
    satuan: str

class KatalogBarang(KatalogIsi):
    id: str
    aktif: bool

# --- warung ---
class Produk(BaseModel):              # nama, kategori, satuan dari katalog
    id: str
    katalog_id: str
    nama: str
    kategori: str
    satuan: str
    harga_jual: int
    harga_beli_terakhir: int | None   # null kalau yang meminta kasir
    stok: int
    stok_minimum: int

class ProdukBaru(BaseModel):          # stok = stok awal
    katalog_id: str
    harga_jual: int
    harga_beli_terakhir: int
    stok: int
    stok_minimum: int

class ProdukUbah(BaseModel):          # tanpa stok: stok hanya berubah lewat penjualan dan terima barang
    harga_jual: int
    harga_beli_terakhir: int
    stok_minimum: int

class ItemKeranjang(BaseModel):
    produk_id: str
    jumlah: int

class Pengguna(BaseModel):
    id: str
    email: str
    peran: Peran

# --- Agen (penyalur) ---
class PenyalurIsi(BaseModel):         # dipakai saat mengubah profil
    nama: str
    telepon: str
    email: str                        # email penerima pesanan
    nib: str                          # 13 digit, data fiktif
    alamat: str

class PenyalurSaya(PenyalurIsi):      # dilihat Agen itu sendiri dan pengelola
    id: str
    status: StatusPenyalur
    alasan_tolak: str | None = None
    aktif: bool
    dibuat_pada: str

class PenyalurRingkas(BaseModel):     # dilihat pemilik warung, tanpa NIB
    id: str
    nama: str
    telepon: str
    email: str
    alamat: str
    ongkir: int                       # ke wilayah warung yang login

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

class PemetaanKolom(BaseModel):       # semua nomor dimulai dari 0
    baris_judul: int
    nama_barang: int
    harga: int
    satuan: int | None = None
    minimal_order: int | None = None

class BarisUnggahan(BaseModel):
    nomor: int                        # nomor baris di Excel
    nama_asli: str
    satuan_asli: str | None           # null kalau kolom satuan tidak ada
    harga: int | None
    minimal_order: int | None
    katalog_id: str | None
    status: StatusBaris
    pesan: str | None = None          # misalnya "Satuan beda: dus, seharusnya pcs"

class Unggahan(BaseModel):
    id: str
    nama_berkas: str
    status: Literal['pratinjau', 'disimpan']
    contoh: list[list[str]]           # 10 baris pertama, untuk pilihan kolom di layar
    pemetaan: PemetaanKolom | None    # null = Agen perlu memilih kolom
    baris: list[BarisUnggahan]        # kosong selama pemetaan null

class PilihanBaris(BaseModel):
    nomor: int
    katalog_id: str | None            # null = baris dilewati

# --- perbandingan Agen ---
class KebutuhanBarang(BaseModel):
    katalog_id: str
    jumlah: int

class ItemPenawaran(BaseModel):
    katalog_id: str
    nama: str
    satuan: str
    harga: int
    minimal_order: int
    jumlah_pesan: int                 # dinaikkan ke minimal order kalau kurang
    subtotal: int

class Penawaran(BaseModel):
    penyalur_id: str
    nama_penyalur: str
    items: list[ItemPenawaran]
    tidak_tersedia: list[str]         # nama barang yang tidak dijual Agen ini
    subtotal: int
    ongkir: int
    total: int

# --- Asisten ---
class LangkahAgen(BaseModel):
    run_id: str
    urutan: int
    jenis: JenisLangkah
    tool: str | None = None
    input: Any = None
    output: Any = None
    teks: str | None = None
    dibuat_pada: str

class ItemDraft(BaseModel):           # dari AI: tanpa harga
    produk_id: str
    jumlah: int
    alasan: str

class ItemPesanan(BaseModel):         # setelah harga diisi server
    produk_id: str
    nama: str
    satuan: str
    jumlah: int
    harga_beli: int
    alasan: str

class ArgumenKirimPesanan(BaseModel): # aksi_tertunda.argumen untuk kirim_pesanan
    pesanan_id: str
    penyalur_id: str
    nama_penyalur: str
    items: list[ItemPesanan]
    subtotal: int
    ongkir: int
    total: int
    budget: int | None = None

class ArgumenUbahHarga(BaseModel):    # aksi_tertunda.argumen untuk ubah_harga_jual
    produk_id: str
    nama: str
    harga_lama: int
    harga_baru: int
    alasan: str

class AksiTertunda(BaseModel):
    id: str
    run_id: str
    tool: NamaToolBerisiko
    argumen: dict[str, Any]           # bentuknya salah satu dari dua kelas di atas
    status: Literal['menunggu', 'disetujui', 'ditolak']
    alasan_tolak: str | None = None
```

```ts
// frontend/src/lib/types.ts
export type StatusRun = 'berjalan' | 'menunggu_persetujuan' | 'selesai' | 'gagal';
export type JenisLangkah = 'rencana' | 'tool' | 'jawaban' | 'persetujuan' | 'error';
export type NamaToolBerisiko = 'kirim_pesanan' | 'ubah_harga_jual';
export type Peran = 'pengelola' | 'penyalur' | 'pemilik' | 'kasir';
export type StatusPenyalur = 'menunggu' | 'terverifikasi' | 'ditolak';
export type StatusBaris = 'cocok' | 'perlu_dicek' | 'salah';

export type Sesi = { email: string; peran: Peran; warung_id: string | null; nama_warung: string | null;
  penyalur_id: string | null; nama_penyalur: string | null; demo: boolean };

export type Wilayah = { id: string; nama: string };
export type KatalogIsi = { nama: string; kategori: string; satuan: string };
export type KatalogBarang = KatalogIsi & { id: string; aktif: boolean };

export type Produk = { id: string; katalog_id: string; nama: string; kategori: string; satuan: string;
  harga_jual: number; harga_beli_terakhir: number | null; stok: number; stok_minimum: number };
export type ProdukBaru = { katalog_id: string; harga_jual: number; harga_beli_terakhir: number;
  stok: number; stok_minimum: number };
export type ProdukUbah = { harga_jual: number; harga_beli_terakhir: number; stok_minimum: number };
export type ItemKeranjang = { produk_id: string; jumlah: number };
export type Pengguna = { id: string; email: string; peran: Peran };

export type PenyalurIsi = { nama: string; telepon: string; email: string; nib: string; alamat: string };
export type PenyalurSaya = PenyalurIsi & { id: string; status: StatusPenyalur; alasan_tolak: string | null;
  aktif: boolean; dibuat_pada: string };
export type PenyalurRingkas = { id: string; nama: string; telepon: string; email: string; alamat: string; ongkir: number };
export type WilayahLayanan = { wilayah_id: string; ongkir: number };
export type HargaIsi = { harga: number; minimal_order: number };
export type HargaPenyalur = HargaIsi & { katalog_id: string; nama: string; satuan: string; diperbarui_pada: string };
export type PemetaanKolom = { baris_judul: number; nama_barang: number; harga: number;
  satuan: number | null; minimal_order: number | null };
export type BarisUnggahan = { nomor: number; nama_asli: string; satuan_asli: string | null; harga: number | null;
  minimal_order: number | null; katalog_id: string | null; status: StatusBaris; pesan: string | null };
export type Unggahan = { id: string; nama_berkas: string; status: 'pratinjau' | 'disimpan';
  contoh: string[][]; pemetaan: PemetaanKolom | null; baris: BarisUnggahan[] };
export type PilihanBaris = { nomor: number; katalog_id: string | null };

export type KebutuhanBarang = { katalog_id: string; jumlah: number };
export type ItemPenawaran = { katalog_id: string; nama: string; satuan: string; harga: number;
  minimal_order: number; jumlah_pesan: number; subtotal: number };
export type Penawaran = { penyalur_id: string; nama_penyalur: string; items: ItemPenawaran[];
  tidak_tersedia: string[]; subtotal: number; ongkir: number; total: number };

export type LangkahAgen = { run_id: string; urutan: number; jenis: JenisLangkah;
  tool: string | null; input: unknown; output: unknown; teks: string | null; dibuat_pada: string };
export type ItemPesanan = { produk_id: string; nama: string; satuan: string; jumlah: number;
  harga_beli: number; alasan: string };
export type ArgumenKirimPesanan = { pesanan_id: string; penyalur_id: string; nama_penyalur: string;
  items: ItemPesanan[]; subtotal: number; ongkir: number; total: number; budget: number | null };
export type ArgumenUbahHarga = { produk_id: string; nama: string; harga_lama: number; harga_baru: number; alasan: string };
type AksiDasar = { id: string; run_id: string; status: 'menunggu' | 'disetujui' | 'ditolak'; alasan_tolak: string | null };
export type AksiTertunda =
  | (AksiDasar & { tool: 'kirim_pesanan'; argumen: ArgumenKirimPesanan })
  | (AksiDasar & { tool: 'ubah_harga_jual'; argumen: ArgumenUbahHarga });

export type StrukLengkap = { nama_warung: string; nomor_struk: string; dibuat_pada: string;
  metode: 'tunai' | 'non_tunai'; total: number; uang_diterima: number; kembalian: number;
  items: { nama: string; jumlah: number; harga_jual: number; subtotal: number }[] };
```

## 7. Endpoint API

Semua path diawali `/api`. Semua error dikirim sebagai `{ "error": "pesan" }`. Error validasi Pydantic (biasanya 422) diubah menjadi 400 dengan format yang sama.

Kolom Akses berisi peran yang boleh. `publik` berarti tanpa login. Tanpa sesi: 401. Peran salah: 403. ID milik pihak lain: 404. Kolom Lapis merujuk ke bagian 1.

### Umum dan login

| Endpoint | Body | Respons sukses | Respons gagal | Akses | Lapis | Dikerjakan |
|---|---|---|---|---|---|---|
| `GET /api/sehat` | — | `{ ok: true }` | — | publik | 1 | Syahla |
| `GET /api/wilayah` | — | `Wilayah[]` | — | publik | 1 | Syahla |
| `POST /api/auth/daftar` | `{ nama_warung, wilayah_id, alamat, email, password }` | 201 `Sesi` + cookie sesi | 400 (kolom kosong, email tidak valid, password < 8 karakter), 409 `Email sudah terdaftar` | publik | 1 | Syahla |
| `POST /api/auth/daftar-agen` | `{ nama, telepon, nib, alamat, email, password }` | 201 `Sesi` + cookie sesi, status `menunggu` | 400, 409 `Email sudah terdaftar` | publik | 2 | Isam |
| `POST /api/auth/login` | `{ email, password }` | `Sesi` + cookie sesi | 401 `Email atau password salah`, 403 `Akun dinonaktifkan` | publik | 1 | Syahla |
| `POST /api/auth/logout` | — | `{ ok: true }`, cookie dihapus | — | semua peran | 1 | Syahla |
| `GET /api/auth/saya` | — | `Sesi` | 401 | semua peran | 1 | Syahla |
| `GET /api/katalog` | — | `KatalogBarang[]` (yang aktif, pengelola melihat semua) | — | pengelola, penyalur, pemilik | 1 | Isam |

### Warung

| Endpoint | Body | Respons sukses | Respons gagal | Akses | Lapis | Dikerjakan |
|---|---|---|---|---|---|---|
| `GET /api/produk` | — | `Produk[]` | — | pemilik, kasir | 1 | Syahla |
| `POST /api/produk` | `ProdukBaru` | 201 `Produk` | 400 angka negatif atau barang katalog tidak ada, 409 `Barang sudah ada di warung` | pemilik | 1 | Isam |
| `PUT /api/produk/{id}` | `ProdukUbah` | `Produk` | 400, 404 | pemilik | 1 | Isam |
| `DELETE /api/produk/{id}` | — | `{ ok: true }` (`aktif = false`) | 404 | pemilik | 1 | Isam |
| `POST /api/produk/{id}/terima` | `{ jumlah }` | `Produk` | 400 kalau jumlah ≤ 0 | pemilik | 1 | Syahla |
| `POST /api/transaksi` | `{ items: ItemKeranjang[], metode, uang_diterima }` | `{ nomor_struk, total, kembalian }` | 409 `Stok tidak cukup: Telur Ayam`, 400 `Uang kurang` | pemilik, kasir | 1 | Syahla |
| `GET /api/struk/{nomor}` | — | `StrukLengkap` | 404 | publik | 1 | Syahla |
| `GET /api/dasbor` | — | `{ omzet_hari_ini, jumlah_transaksi_hari_ini, stok_menipis: Produk[], aksi_menunggu: number }` | — | pemilik | 1 | Syahla |
| `GET /api/laporan` | — | `{ id, periode_mulai, periode_selesai, dibuat_pada }[]` (terbaru dulu) | — | pemilik | 1 | Syahla |
| `GET /api/laporan/{id}` | — | `{ id, periode_mulai, periode_selesai, isi, dibuat_pada }` | 404 | pemilik | 1 | Syahla |
| `GET /api/penyalur` | — | `PenyalurRingkas[]` (hanya yang lolos syarat rekomendasi) | — | pemilik | 1 | Syahla |
| `POST /api/penyalur/banding` | `{ barang: KebutuhanBarang[] }` | `Penawaran[]` (urutan di bagian 5) | 400 kalau kosong atau jumlah ≤ 0 | pemilik | 1 | Syahla |
| `GET /api/pengguna` | — | `Pengguna[]` | — | pemilik | 3 | Isam |
| `POST /api/pengguna` | `{ email, password }` | 201 `Pengguna` (selalu `kasir`) | 400, 409 `Email sudah terdaftar` | pemilik | 3 | Isam |
| `POST /api/demo/reset` | — | `{ ok: true }` | 403 `Khusus warung demo` | pemilik | 1 | Syahla |

### Asisten dan persetujuan

| Endpoint | Body | Respons sukses | Respons gagal | Akses | Lapis | Dikerjakan |
|---|---|---|---|---|---|---|
| `POST /api/agen/run` | `{ pesan, run_id, lanjutan }` | 202 `{ status: 'berjalan' }` langsung, run jalan di BackgroundTasks | 400 pesan kosong, 404 `lanjutan` ke run yang tidak ada di warung ini, 409 `run_id` baru sudah terpakai, 429 batas harian habis | pemilik | 1 | Naira |
| `GET /api/agen/run/{id}` | — | `{ status, langkah: LangkahAgen[], aksi: AksiTertunda \| null }` | 404 | pemilik | 1 | Naira |
| `GET /api/agen/run` | — | `{ id, perintah, status, dibuat_pada, keputusan: 'disetujui' \| 'ditolak' \| null }[]` (terbaru dulu, maks 50) | — | pemilik | 1 | Naira |
| `POST /api/aksi/{id}/setujui` | `{ jumlah?: { produk_id, jumlah }[] }` | `{ status: 'disetujui' }` | 400 validasi, 409 sudah diputuskan | pemilik | 1 | Syahla |
| `POST /api/aksi/{id}/tolak` | `{ alasan }` | `{ status: 'ditolak' }` | 400 alasan kosong, 409 sudah diputuskan | pemilik | 1 | Syahla |

### Agen (penyalur)

| Endpoint | Body | Respons sukses | Respons gagal | Akses | Lapis | Dikerjakan |
|---|---|---|---|---|---|---|
| `GET /api/penyalur/saya` | — | `PenyalurSaya` | — | penyalur | 2 | Isam |
| `PUT /api/penyalur/saya` | `PenyalurIsi` | `PenyalurSaya` (status bisa kembali `menunggu`) | 400 | penyalur | 2 | Isam |
| `GET /api/penyalur/saya/wilayah` | — | `WilayahLayanan[]` | — | penyalur | 2 | Isam |
| `PUT /api/penyalur/saya/wilayah` | `{ wilayah: WilayahLayanan[] }` (menimpa semua) | `WilayahLayanan[]` | 400 | penyalur | 2 | Isam |
| `GET /api/penyalur/saya/harga` | — | `HargaPenyalur[]` | — | penyalur | 2 | Isam |
| `PUT /api/penyalur/saya/harga/{katalog_id}` | `HargaIsi` | `HargaPenyalur` (tambah atau timpa) | 400, 404 barang katalog tidak ada | penyalur | 2 | Isam |
| `DELETE /api/penyalur/saya/harga/{katalog_id}` | — | `{ ok: true }` | 404 | penyalur | 2 | Isam |
| `GET /api/penyalur/saya/template` | — | berkas `.xlsx` | — | penyalur | 3 | Isam |
| `POST /api/penyalur/saya/unggahan` | multipart, field `berkas` | 201 `Unggahan` (belum tersimpan ke harga) | 400 bukan `.xlsx`, > 1 MB, > 200 baris, > 20 kolom, atau kosong | penyalur | 3 | Isam |
| `PUT /api/penyalur/saya/unggahan/{id}/kolom` | `PemetaanKolom` | `Unggahan` dengan `baris` yang dihitung ulang | 400 nomor kolom tidak ada atau kolom nama = harga, 404, 409 sudah disimpan | penyalur | 3 | Isam |
| `POST /api/penyalur/saya/unggahan/{id}/simpan` | `{ baris: PilihanBaris[] }` | `{ tersimpan: number }` | 400 kolom belum dipilih, baris `salah`, atau barang ganda, 404, 409 sudah disimpan | penyalur | 3 | Isam |

### Pengelola

| Endpoint | Body | Respons sukses | Respons gagal | Akses | Lapis | Dikerjakan |
|---|---|---|---|---|---|---|
| `GET /api/pengelola/penyalur` | — | `PenyalurSaya[]` (yang `menunggu` dulu) | — | pengelola | 2 | Isam |
| `GET /api/pengelola/penyalur/{id}/harga` | — | `HargaPenyalur[]` | 404 | pengelola | 2 | Isam |
| `POST /api/pengelola/penyalur/{id}/verifikasi` | `{ disetujui: boolean, alasan?: string }` | `PenyalurSaya` | 400 menolak tanpa alasan, 404 | pengelola | 2 | Isam |
| `POST /api/katalog` | `KatalogIsi` | 201 `KatalogBarang` | 400, 409 `Nama barang sudah ada` | pengelola | 2 | Isam |
| `PUT /api/katalog/{id}` | `{ nama, kategori, aktif }` (tanpa satuan) | `KatalogBarang` | 400, 404, 409 | pengelola | 2 | Isam |
| `PUT /api/pengelola/penyalur/{id}/aktif` | `{ aktif: boolean }` | `{ ok: true }` | 404 | pengelola | 3 | Isam |
| `GET /api/pengelola/warung` | — | `{ id, nama, aktif, dibuat_pada }[]` | — | pengelola | 3 | Isam |
| `PUT /api/pengelola/warung/{id}/aktif` | `{ aktif: boolean }` | `{ ok: true }` | 404 | pengelola | 3 | Isam |

Catatan:

- `GET /api/produk` mengirim `harga_beli_terakhir: null` kalau yang meminta kasir. Pengosongan dilakukan di router. Fungsi `ambil_stok` tetap mengembalikan harga beli karena dipakai Asisten.
- "Hari ini" di `/api/dasbor` dihitung menurut WIB. `stok_menipis` berisi produk dengan stok < stok_minimum.
- `PUT /api/produk/{id}` boleh mengganti harga jual, karena pemilik sendiri yang mengisi form. Gerbang persetujuan tetap wajib untuk perubahan harga yang diusulkan **Asisten**.
- Saat pemilik mengubah jumlah di kartu persetujuan, server menghitung ulang subtotal dan total. Harga dan ongkir tetap dari draft.
- Semua email pesanan dikirim ke `EMAIL_PENYALUR_TIRUAN`, bukan ke email yang diketik Agen. Isi email: nama Agen dan email tujuan aslinya, nama warung, alamat kirim, daftar pesanan, ongkir, dan total. Ini mencegah aplikasi publik dipakai mengirim email ke orang sungguhan.
- `run_id` dibuat browser dengan `crypto.randomUUID()`. `lanjutan: true` untuk melanjutkan percakapan di run lama.
- Frontend membaca kemajuan Asisten dengan polling `GET /api/agen/run/{id}` setiap 1 detik sampai status bukan `berjalan`.
- Batas run: 12 langkah, timeout 30 detik per panggilan Gemini.
- Batas harian: warung selain warung demo paling banyak `BATAS_RUN_HARIAN` run baru per hari WIB. Agen paling banyak 10 unggahan per hari. Keduanya menjaga kuota Gemini.

## 8. Login dan hak akses

### Hak akses

"Lihat" berarti tidak bisa mengubah. "Miliknya" berarti hanya data akun itu sendiri.

| Akses | Pengelola | Agen | Pemilik | Kasir |
|---|---|---|---|---|
| **Akun** | | | | |
| Cara mendapat akun | seed | daftar sendiri | daftar sendiri | dibuat pemilik |
| Verifikasi Agen | ya | – | – | – |
| Katalog barang | kelola | lihat | lihat | – |
| Nonaktifkan Agen atau warung | ya | – | – | – |
| Buat akun kasir | – | – | ya | – |
| **Data Agen** | | | | |
| Profil dan kontak Agen | lihat | miliknya | lihat, jika lolos syarat | – |
| Nomor NIB | lihat | miliknya | hanya label "Terverifikasi" | – |
| Harga, wilayah, ongkir, unggah Excel | lihat harga | miliknya | lihat, jika lolos syarat | – |
| **Data warung** (hanya warungnya sendiri) | | | | |
| Mencatat penjualan dan memberi struk | – | – | ya | ya |
| Stok dan harga jual | – | – | kelola | lihat |
| Harga beli, omzet, laba, laporan | – | – | ya | – |
| Menerima barang | – | – | ya | – |
| Memakai Asisten | – | – | ya | – |
| Menyetujui pesanan dan perubahan harga | – | – | ya | – |
| Reset data demo | – | – | ya, hanya warung demo | – |

Pembeli membuka struk tanpa login.

Aturan tambahan:

1. **Pengelola tidak bisa melihat** omzet, stok, transaksi, laporan, atau percakapan Asisten milik warung. Ini disengaja demi privasi.
2. **Pengelola tidak bisa mengubah harga Agen.** Harga janggal ditangani dengan menonaktifkan Agen sampai diperbaiki.
3. Agen yang belum terverifikasi boleh login, mengisi profil, dan mengisi harga, tapi tidak dilihat warung mana pun.
4. **Asisten bukan peran.** Asisten bekerja atas nama pemilik yang login, dengan akses yang tidak lebih besar dari pemilik itu, dan tetap butuh persetujuan untuk aksi berisiko.
5. Agen menerima pesanan lewat email, belum lewat aplikasi.
6. Lupa password, verifikasi email, hapus akun, dan memindahkan akun tidak dibuat.

### Cara kerja

- `POST /api/auth/daftar` membuat baris `warung` dan akun `pemilik` dalam **satu** transaksi database, lalu langsung memasang cookie sesi. Warung baru kosong: tidak ada barang atau transaksi. `POST /api/auth/daftar-agen` sama, untuk `penyalur`.
- Akun pengelola hanya dibuat `scripts/seed.py`. Tidak ada endpoint untuk mendaftarkannya.
- Supabase hanya dipakai sebagai database. Login ditangani backend sendiri (tanpa Supabase Auth).
- `POST /api/auth/login` mencocokkan password dengan hash bcrypt di tabel `pengguna`, lalu memasang cookie httpOnly `sesi` berisi JWT dengan isi `Sesi` (PyJWT, `SESSION_SECRET`, 7 hari, SameSite=Lax, Secure di production).
- Karena browser hanya bicara ke domain frontend, cookie ini cookie domain sendiri, bukan cookie pihak ketiga.
- Backend memeriksa lewat dependency di `app/auth.py`. Semuanya mengembalikan `Sesi`:

  | Dependency | Peran yang lolos | Pesan 403 |
  |---|---|---|
  | `butuh_login` | semua peran | – |
  | `butuh_warung` | pemilik, kasir | `Khusus warung` |
  | `butuh_pemilik` | pemilik | `Khusus pemilik` |
  | `butuh_penyalur` | penyalur | `Khusus Agen` |
  | `butuh_pengelola` | pengelola | `Khusus pengelola` |

  `GET /api/katalog` memakai `butuh_login`, lalu menolak kasir dengan `Khusus pemilik`.
- Menonaktifkan akun (lapis 3): login ditolak 403, dan dependency di atas mengecek kolom `aktif` di database, karena JWT lama masih berlaku sampai 7 hari.
- `frontend/src/proxy.ts` cukup mengecek cookie `sesi` ada untuk `/admin/*`, `/kasir`, `/agen/*`, dan `/pengelola/*`. Ini hanya kenyamanan.
- Setelah login: kasir ke `/kasir`, pemilik ke `/admin`, Agen ke `/agen`, pengelola ke `/pengelola`. Pemilik juga boleh membuka `/kasir`.

### Akun demo

| Akun | Isi | Password dari env | Ditulis di README |
|---|---|---|---|
| pemilik | warung demo | `PASSWORD_DEMO_PEMILIK` | ya |
| kasir | warung demo | `PASSWORD_DEMO_KASIR` | ya |
| penyalur | salah satu Agen demo | `PASSWORD_DEMO_PENYALUR` | ya |
| pengelola | – | `PASSWORD_PENGELOLA` | **tidak** |

Akun pengelola tidak ditulis di README karena repo publik: siapa pun bisa masuk, menolak semua Agen, lalu demo rusak. Tunjukkan perannya lewat screenshot proposal dan live demo.

## 9. Tanda tangan fungsi data

Error dilempar sebagai kelas di `app/errors.py`. Pemilik data (`warung_id` atau `penyalur_id`) selalu argumen pertama (bagian 5, *Isolasi data*).

```python
# backend/app/db/warung.py  (Syahla)
daftar_warung(nama_warung: str, wilayah_id: str, alamat: str, email: str, password: str) -> Sesi
    # warung + akun pemilik dalam satu transaksi, gagal dengan EmailTerpakai atau ValidasiGagal

# backend/app/db/pengguna.py
cari_pengguna(email: str) -> dict | None        # { sesi: Sesi, hash_password, aktif }, dipakai login (Syahla)
daftar_pengguna(warung_id: str) -> list[Pengguna]                                      # Isam, lapis 3
buat_kasir(warung_id: str, email: str, password: str) -> Pengguna                      # Isam, lapis 3

# backend/app/db/katalog.py
daftar_wilayah() -> list[Wilayah]                                                      # Syahla
daftar_katalog(termasuk_nonaktif: bool = False) -> list[KatalogBarang]                 # Isam
buat_katalog(data: KatalogIsi) -> KatalogBarang                                        # Isam, lapis 2
ubah_katalog(katalog_id: str, nama: str, kategori: str, aktif: bool) -> KatalogBarang  # Isam, lapis 2

# backend/app/db/produk.py
buat_produk(warung_id: str, data: ProdukBaru) -> Produk                                # Isam
ubah_produk(warung_id: str, produk_id: str, data: ProdukUbah) -> Produk                # Isam
nonaktifkan_produk(warung_id: str, produk_id: str) -> None                             # Isam
ambil_stok(warung_id: str, produk_ids: list[str] | None = None) -> list[Produk]        # Syahla
ubah_harga_jual(warung_id: str, produk_id: str, harga_baru: int) -> Produk             # Syahla
terima_barang(warung_id: str, produk_id: str, jumlah: int) -> Produk                   # Syahla
    # stok +, jumlah harus > 0, kalau tidak ValidasiGagal('Jumlah harus lebih dari 0')

# backend/app/db/transaksi.py  (Syahla)
buat_transaksi(warung_id: str, items: list[ItemKeranjang], metode: Literal['tunai', 'non_tunai'], uang_diterima: int) -> dict
    # { nomor_struk, total, kembalian }, gagal dengan StokTidakCukup atau UangKurang
ambil_struk(nomor: str) -> dict | None          # publik, bentuk StrukLengkap
ringkas_penjualan(warung_id: str, mulai: str, selesai: str) -> list[dict]
    # { produk_id, nama, terjual, omzet, laba_kotor }

# backend/app/db/banding.py  (Syahla, dipakai Asisten dan halaman pemilik)
daftar_penyalur_layak(warung_id: str) -> list[PenyalurRingkas]
bandingkan_penyalur(warung_id: str, barang: list[KebutuhanBarang]) -> list[Penawaran]
    # hanya Agen yang lolos syarat bagian 5, urut kelengkapan lalu total termurah

# backend/app/db/pesanan.py  (Syahla)
simpan_draft_pesanan(warung_id: str, run_id: str, penyalur_id: str, items: list[ItemDraft], budget: int | None) -> ArgumenKirimPesanan
    # harga dan ongkir diisi server, ValidasiGagal kalau melebihi budget, TidakDitemukan kalau barang atau Agen tidak layak
tandai_pesanan_dikirim(warung_id: str, pesanan_id: str) -> None

# backend/app/db/laporan.py  (Syahla)
simpan_laporan(warung_id: str, run_id: str, mulai: str, selesai: str, isi: str) -> dict   # { id }
ambil_laporan(warung_id: str, laporan_id: str) -> dict | None

# backend/app/db/penyalur.py  (Isam, lapis 2 kecuali disebut lain)
daftar_penyalur_baru(data: PenyalurIsi, password: str) -> Sesi
    # penyalur + akun dalam satu transaksi, email login = email pesanan awal
ambil_penyalur(penyalur_id: str) -> PenyalurSaya
ubah_penyalur(penyalur_id: str, data: PenyalurIsi) -> PenyalurSaya      # nama atau nib berubah → status 'menunggu'
ambil_wilayah(penyalur_id: str) -> list[WilayahLayanan]
simpan_wilayah(penyalur_id: str, wilayah: list[WilayahLayanan]) -> list[WilayahLayanan]
daftar_harga(penyalur_id: str) -> list[HargaPenyalur]
simpan_harga(penyalur_id: str, katalog_id: str, data: HargaIsi) -> HargaPenyalur
hapus_harga(penyalur_id: str, katalog_id: str) -> None

# backend/app/db/unggahan.py  (Isam, lapis 3)
simpan_pratinjau(penyalur_id: str, nama_berkas: str, isi_mentah: list[list], pemetaan: PemetaanKolom | None, baris: list[BarisUnggahan]) -> Unggahan
ambil_isi_mentah(penyalur_id: str, unggahan_id: str) -> list[list]
ubah_pemetaan(penyalur_id: str, unggahan_id: str, pemetaan: PemetaanKolom, baris: list[BarisUnggahan]) -> Unggahan
terapkan_unggahan(penyalur_id: str, unggahan_id: str, pilihan: list[PilihanBaris]) -> int   # jumlah harga tersimpan

# backend/app/excel.py  (Isam, lapis 3)
# semuanya kode biasa, tanpa AI
baca_sel(isi: bytes) -> list[list]              # isi sel sheet pertama. ValidasiGagal kalau berkas tidak sesuai batas
contoh_untuk_ai(sel: list[list]) -> list[list[str]]   # 10 baris pertama, angka diganti '<angka>'
kenali_template(sel: list[list]) -> PemetaanKolom | None   # judul persis template
susun_baris(sel: list[list], pemetaan: PemetaanKolom) -> list[BarisUnggahan]   # angka dibaca di sini
buat_template(katalog: list[KatalogBarang]) -> bytes

# backend/app/db/pengelola.py  (Isam, lapis 2–3)
semua_penyalur() -> list[PenyalurSaya]
verifikasi_penyalur(penyalur_id: str, disetujui: bool, alasan: str | None) -> PenyalurSaya
atur_aktif_penyalur(penyalur_id: str, aktif: bool) -> None
semua_warung() -> list[dict]                    # { id, nama, aktif, dibuat_pada }, tanpa data usaha
atur_aktif_warung(warung_id: str, aktif: bool) -> None

# backend/app/email.py  (Syahla)
kirim_email_pesanan(warung_id: str, pesanan_id: str) -> dict   # { terkirim: True }

# backend/app/persetujuan.py  (Syahla)
setujui_aksi(warung_id: str, aksi_id: str, jumlah: list[dict] | None = None) -> dict   # { status: 'disetujui' }
tolak_aksi(warung_id: str, aksi_id: str, alasan: str) -> dict                          # { status: 'ditolak' }

# backend/app/db/agen.py  (Naira, dipakai Syahla di S4)
ambil_aksi(warung_id: str, aksi_id: str) -> AksiTertunda      # TidakDitemukan kalau milik warung lain

# backend/app/agen/runner.py  (Naira, dipakai persetujuan.py)
jalankan_run(warung_id: str, run_id: str, pesan: str, lanjutan: bool, model: ModelAgen | None = None) -> StatusRun
lanjutkan_run(warung_id: str, run_id: str, hasil: dict, model: ModelAgen | None = None) -> StatusRun
    # hasil = { tool, disetujui: bool, hasil?, alasan? }

# backend/app/agen/pencocokan.py  (Naira, lapis 3, dipakai router unggahan)
kenali_kolom(contoh: list[list[str]], model=None) -> PemetaanKolom | None
    # hanya nomor baris dan kolom. Tidak yakin, tidak masuk akal, atau Gemini error → None, tidak melempar error
cocokkan_nama(nama: list[str], katalog: list[KatalogBarang], model=None) -> list[str | None]
    # panjang hasil = panjang nama. ID di luar katalog jadi None. Gemini error → semua None, tidak melempar error
```

## 10. Error

| Kelas (`app/errors.py`) | HTTP | Contoh pesan |
|---|---|---|
| `StokTidakCukup(nama)` | 409 | `Stok tidak cukup: Telur Ayam` |
| `UangKurang` | 400 | `Uang kurang` |
| `ValidasiGagal(pesan)` | 400 | `Validasi: jumlah harus lebih dari 0` |
| `SudahDiputuskan` | 409 | `Sudah diputuskan` |
| `SudahAda(pesan)` | 409 | `Barang sudah ada di warung` |
| `EmailTerpakai` | 409 | `Email sudah terdaftar` |
| `TidakDitemukan(pesan)` | 404 | `Struk tidak ditemukan` |
| batas harian habis | 429 | `Batas perintah asisten hari ini sudah habis` |
| belum login | 401 | `Silakan masuk dulu` |
| peran tidak boleh | 403 | lihat tabel dependency di bagian 8 |
| akun nonaktif | 403 | `Akun dinonaktifkan` |
| reset di warung selain demo | 403 | `Khusus warung demo` |
| error lain | 500 | `Terjadi kesalahan di server` |

## 11. Environment variable

`backend/.env`:

| Nama | Isi |
|---|---|
| `DATABASE_URL` | `postgresql+psycopg://postgres.<ref>:<password>@<host-session-pooler>:5432/postgres` (proyek utama) |
| `DATABASE_URL_TEST` | proyek Supabase kedua khusus tes, atau Postgres lokal dari `docker-compose.yml` |
| `GEMINI_API_KEY` | kunci Gemini API |
| `GEMINI_MODEL` | model Flash terbaru dari dokumentasi Google |
| `RESEND_API_KEY`, `EMAIL_PENGIRIM` | email |
| `EMAIL_PENYALUR_TIRUAN` | inbox milik tim yang menerima semua email pesanan |
| `SESSION_SECRET` | string acak panjang |
| `PASSWORD_DEMO_PEMILIK`, `PASSWORD_DEMO_KASIR`, `PASSWORD_DEMO_PENYALUR` | password akun demo, dipakai `scripts/seed.py` |
| `PASSWORD_PENGELOLA` | password akun pengelola, jangan ditulis di README |
| `BATAS_RUN_HARIAN` | batas run Asisten per warung per hari, selain warung demo (default 20) |

`frontend/.env.local`:

| Nama | Isi |
|---|---|
| `BACKEND_URL` | `http://localhost:8000` di laptop, URL backend production di Vercel |

## 12. Deploy

- **Frontend:** Vercel, Root Directory `frontend`.
- **Database:** Supabase. Proyek gratis bisa dijeda kalau lama tidak dipakai. Pastikan ada aktivitas rutin sampai 19 Januari 2027 dan cek statusnya sebelum presentasi.
- **Backend Python:** diputuskan Syahla dan Isam paling lambat 23 Desember. Syarat: tidak tidur atau cold start lama saat demo live, hidup sampai 19 Januari 2027, gratis atau murah, bisa menjalankan proses yang terus hidup (untuk BackgroundTasks). Kandidat yang perlu dicek harga dan batas gratisnya: Railway, Render (layanan gratisnya bisa tidur), Fly.io.
- **Pilihan final backend:** _(isi di sini)_

## 13. Data demo (seed)

- 1 warung demo (25 barang, transaksi 28 hari, stok Telur Ayam di bawah minimum) dengan akun pemilik dan kasir.
- Katalog sekitar 40 barang, 6 wilayah dengan nama fiktif.
- 5 Agen demo dengan nama, telepon, dan NIB fiktif: 3 terverifikasi dan melayani wilayah warung demo, 1 terverifikasi tapi tidak melayani wilayah itu, 1 berstatus `menunggu` (untuk menunjukkan verifikasi).
- Harga dibuat supaya **Agen dengan harga telur per kg termurah bukan yang total termurah**, karena ongkirnya lebih besar. Ini momen yang ditunjukkan ke juri.
- `POST /api/demo/reset` mengembalikan data warung demo, profil, status, wilayah, dan harga Agen demo, serta barang katalog dari seed. Baris `warung`, `penyalur`, dan `pengguna` demo tidak dihapus, supaya sesi login dan pesanan warung lain tetap berlaku.
