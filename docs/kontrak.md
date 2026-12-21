# Kontrak Bersama

Revisi 22 Des 2026: frontend Next.js, backend Python (FastAPI), database Supabase Postgres.

Kontrak ini disepakati sebelum ada yang menulis fitur. Kalau ada yang perlu diubah, ubah dokumen ini dulu, lalu kabari yang lain (lihat `CONTRIBUTING.md` bagian 7). Kontrak ini yang membuat empat orang bisa bekerja paralel tanpa saling menunggu.

Dokumen asal: *Rencana implementasi: Asisten Restok Warung* (bagian *Kontrak bersama*). Kalau isinya berbeda, perbarui keduanya.

---

## 1. Aturan global

- Semua data adalah data sintetis. Tidak ada data pelanggan atau warung asli di database.
- Repo publik. Kunci API hanya di environment variable. Commit `frontend/.env.example` dan `backend/.env.example`, jangan commit `frontend/.env.local` atau `backend/.env`.
- Semua teks di layar memakai Bahasa Indonesia.
- Format uang `Rp1.850.000` lewat `formatRupiah(n)` (frontend) / `format_rupiah(n)` (backend).
- Waktu ditampilkan dalam WIB (Asia/Jakarta).
- Tool berisiko hanya dua: `kirim_pesanan` dan `ubah_harga_jual`.
- Agen maksimal 12 langkah per run.
- Fitur dibekukan 3 Januari 2027. Kumpul karya 6 Januari 2027 23.59 WIB. Link harus tetap hidup sampai 19 Januari 2027.
- Kerja di branch stack masing-masing (`frontend`, `backend`, `agen`), merge ke `main` lewat pull request yang dicek satu orang lain, paling lambat setiap 2 hari.

## 2. Fokus review

Lima hal yang paling mungkin merusak demo. Setiap baris punya tes di tugas pemiliknya.

| # | Kasus | Hasil yang benar | Tes |
|---|---|---|---|
| 1 | Dua transaksi membeli stok terakhir hampir bersamaan | Stok tidak minus, transaksi kedua ditolak "Stok tidak cukup" | S2 |
| 2 | Tombol Setujui ditekan dua kali | Email ke supplier hanya terkirim sekali | S4 |
| 3 | Gemini error, timeout, atau memanggil tool yang tidak ada | Run berstatus `gagal` dengan pesan jelas, aplikasi tidak crash | N2 |
| 4 | Draft melebihi budget atau berisi barang yang tidak ada | Tool menolak dan mengirim error ke otak, draft tidak disimpan | N1 |
| 5 | Jumlah diubah jadi 0 atau negatif di kartu persetujuan | Ditolak dengan pesan validasi, aksi tetap `menunggu` | S4 |

## 3. Siapa memegang folder apa

- `frontend/`: Haykal.
- `backend/app/` (kecuali `agen/` dan `db/agen.py`): Syahla.
- `backend/app/agen/` dan `backend/app/db/agen.py`: Naira.
- `backend/scripts/data_seed.py`, `seed.py`, `migrations/001_skema.sql`: Isam (bersama Syahla).

## 4. Arsitektur

```
Browser (HP / tablet / laptop)
   │  hanya ke domain frontend
   ▼
Next.js di Vercel ── rewrites /api/* ──► FastAPI (backend Python)
                                           ├─ API kasir
                                           ├─ Agent runner ──► Gemini API
                                           ├─ Gerbang persetujuan ──► Resend (email supplier)
                                           └─ SQLAlchemy + psycopg ──► Supabase Postgres
```

- Browser memanggil path relatif `/api/...`. `next.config.ts` meneruskannya ke `BACKEND_URL`.
- Tool berisiko disimpan sebagai aksi tertunda dan baru dijalankan oleh endpoint persetujuan.

## 5. Aturan data (Supabase Postgres)

- Backend Python terhubung langsung ke Postgres Supabase lewat connection string (SQLAlchemy + psycopg). Connection string diambil dari tombol **Connect** di dasbor Supabase, pilih **Session pooler** (bisa lewat IPv4). Library `supabase-py` tidak dipakai, supaya query dan transaksi ditulis biasa.
- Row Level Security (RLS) dinyalakan di semua tabel tanpa policy, jadi tabel tidak bisa dibaca lewat API publik Supabase. Backend tetap bisa membaca karena masuk sebagai user `postgres`, pemilik tabel.
- Uang disimpan sebagai `integer` Rupiah bulat, bukan desimal.
- ID memakai `uuid` dengan default `gen_random_uuid()`.
- Struk memakai `nomor_struk text`, format `TRX-YYYYMMDD-0001`. Urutannya dari tabel `penomoran_struk (tanggal date primary key, terakhir integer)`:
  ```sql
  INSERT INTO penomoran_struk (tanggal, terakhir) VALUES (:tanggal, 1)
  ON CONFLICT (tanggal) DO UPDATE SET terakhir = penomoran_struk.terakhir + 1
  RETURNING terakhir;
  ```
  dijalankan di dalam transaksi yang sama dengan penjualan.
- Kolom JSON memakai `jsonb`: `pesanan_supplier.items`, `aksi_tertunda.argumen`, `langkah_agen.input`, `langkah_agen.output`, `run_agen.riwayat`. Kolom `riwayat` menyimpan percakapan Gemini, dan inilah yang membuat run bisa dilanjutkan setelah persetujuan.
- Waktu disimpan sebagai `timestamptz`. API mengirim ISO 8601 berakhiran `Z`. Frontend menampilkannya dalam WIB.
- Semua fungsi backend sinkron (`def`, bukan `async def`).

### Tabel

| Tabel | Kolom penting |
|---|---|
| `produk` | id, nama, kategori, satuan, harga_jual, harga_beli_terakhir, stok, stok_minimum |
| `transaksi` | id, nomor_struk, metode (`tunai` / `non_tunai`), total, uang_diterima, kembalian, dibuat_pada |
| `item_transaksi` | id, transaksi_id, produk_id, jumlah, harga_jual_saat_itu, harga_beli_saat_itu |
| `supplier` | id, nama, email, hari_kirim |
| `harga_supplier` | supplier_id, produk_id, harga_beli, minimal_order |
| `pesanan_supplier` | id, run_id, supplier_id, items (jsonb), total, status (`draft` / `dikirim` / `diterima` / `ditolak`), dibuat_pada |
| `laporan` | id, run_id, periode_mulai, periode_selesai, isi (markdown), dibuat_pada |
| `run_agen` | id, perintah, status, riwayat (jsonb), dibuat_pada |
| `langkah_agen` | run_id, urutan, jenis, tool, input (jsonb), output (jsonb), teks, dibuat_pada |
| `aksi_tertunda` | id, run_id, tool, argumen (jsonb), status (`menunggu` / `disetujui` / `ditolak`), alasan_tolak, diputuskan_pada |
| `pengguna` | id, email, hash_password |
| `penomoran_struk` | tanggal, terakhir |

Laba kotor = `harga_jual_saat_itu − harga_beli_saat_itu`. Harga disalin ke `item_transaksi` saat bayar, supaya laporan lama tidak berubah ketika harga diganti.

### Stok aman

Di `buat_transaksi`, dalam **satu** transaksi database:

1. Gabungkan item dengan produk yang sama.
2. Untuk tiap item:
   ```sql
   UPDATE produk SET stok = stok - :jumlah WHERE id = :id AND stok >= :jumlah;
   ```
   Kalau baris yang berubah 0: rollback, lempar `StokTidakCukup(nama)`.
3. Postgres mengunci baris yang di-update sampai commit, jadi dua transaksi yang berebut stok terakhir tidak bisa lolos dua-duanya.

### Kunci persetujuan

```sql
UPDATE aksi_tertunda SET status = 'disetujui', diputuskan_pada = now()
WHERE id = :id AND status = 'menunggu';
```

Kalau baris yang berubah 0: lempar `SudahDiputuskan`.

## 6. Tipe bersama

Sumber utama: `backend/app/schemas.py`. `frontend/src/lib/types.ts` adalah salinannya dengan nama field sama persis (snake_case). Field kosong dikirim sebagai `null`.

```python
# backend/app/schemas.py
from typing import Any, Literal
from pydantic import BaseModel

StatusRun = Literal['berjalan', 'menunggu_persetujuan', 'selesai', 'gagal']
JenisLangkah = Literal['rencana', 'tool', 'jawaban', 'persetujuan', 'error']
NamaToolBerisiko = Literal['kirim_pesanan', 'ubah_harga_jual']

class Produk(BaseModel):
    id: str
    nama: str
    kategori: str
    satuan: str
    harga_jual: int
    harga_beli_terakhir: int
    stok: int
    stok_minimum: int

class ItemKeranjang(BaseModel):
    produk_id: str
    jumlah: int

class LangkahAgen(BaseModel):
    run_id: str
    urutan: int
    jenis: JenisLangkah
    tool: str | None = None
    input: Any = None
    output: Any = None
    teks: str | None = None
    dibuat_pada: str

class AksiTertunda(BaseModel):
    id: str
    run_id: str
    tool: NamaToolBerisiko
    argumen: dict[str, Any]
    status: Literal['menunggu', 'disetujui', 'ditolak']
    alasan_tolak: str | None = None

class ItemPesanan(BaseModel):
    produk_id: str
    nama: str
    jumlah: int
    harga_beli: int
    alasan: str
```

```ts
// frontend/src/lib/types.ts
export type Produk = { id: string; nama: string; kategori: string; satuan: string;
  harga_jual: number; harga_beli_terakhir: number; stok: number; stok_minimum: number };
export type ItemKeranjang = { produk_id: string; jumlah: number };
export type StatusRun = 'berjalan' | 'menunggu_persetujuan' | 'selesai' | 'gagal';
export type JenisLangkah = 'rencana' | 'tool' | 'jawaban' | 'persetujuan' | 'error';
export type LangkahAgen = { run_id: string; urutan: number; jenis: JenisLangkah;
  tool: string | null; input: unknown; output: unknown; teks: string | null; dibuat_pada: string };
export type NamaToolBerisiko = 'kirim_pesanan' | 'ubah_harga_jual';
export type AksiTertunda = { id: string; run_id: string; tool: NamaToolBerisiko;
  argumen: Record<string, unknown>; status: 'menunggu' | 'disetujui' | 'ditolak'; alasan_tolak: string | null };
export type ItemPesanan = { produk_id: string; nama: string; jumlah: number; harga_beli: number; alasan: string };
export type StrukLengkap = { nomor_struk: string; dibuat_pada: string; metode: 'tunai' | 'non_tunai';
  total: number; uang_diterima: number; kembalian: number;
  items: { nama: string; jumlah: number; harga_jual: number; subtotal: number }[] };
```

## 7. Endpoint API

Semua path diawali `/api`. Semua error dikirim sebagai `{ "error": "pesan" }`. Error validasi Pydantic (biasanya 422) diubah menjadi 400 dengan format yang sama. Login "ya" berarti butuh cookie sesi pemilik (tanpa cookie: 401).

| Endpoint | Body | Respons sukses | Respons gagal | Login | Pemilik |
|---|---|---|---|---|---|
| `GET /api/produk` | — | `Produk[]` | — | tidak | Syahla |
| `POST /api/transaksi` | `{ items: ItemKeranjang[], metode: 'tunai' \| 'non_tunai', uang_diterima }` | `{ nomor_struk, total, kembalian }` | 409 `Stok tidak cukup: Telur`, 400 `Uang kurang` | tidak | Syahla |
| `GET /api/struk/{nomor}` | — | `StrukLengkap` | 404 | tidak | Syahla |
| `POST /api/produk/{id}/terima` | `{ jumlah }` | `Produk` | 400 kalau jumlah ≤ 0 | ya | Syahla |
| `POST /api/agen/run` | `{ pesan, run_id, lanjutan }` | 202 `{ status: 'berjalan' }` langsung, run jalan di BackgroundTasks | 400 kalau pesan kosong | ya | Naira |
| `GET /api/agen/run/{id}` | — | `{ status, langkah: LangkahAgen[], aksi: AksiTertunda \| null }` | 404 | ya | Naira |
| `POST /api/aksi/{id}/setujui` | `{ argumen? }` | `{ status: 'disetujui' }` | 400 validasi, 409 sudah diputuskan | ya | Syahla |
| `POST /api/aksi/{id}/tolak` | `{ alasan }` | `{ status: 'ditolak' }` | 409 sudah diputuskan | ya | Syahla |
| `GET /api/supplier-tiruan/harga?produk_id=` | — | `{ supplier_id, nama, harga_beli, minimal_order }[]` | — | tidak | Syahla |
| `POST /api/auth/login` | `{ email, password }` | `{ email }` + cookie sesi | 401 `Email atau password salah` | tidak | Syahla |
| `POST /api/auth/logout` | — | `{ ok: true }`, cookie dihapus | — | ya | Syahla |
| `GET /api/auth/saya` | — | `{ email }` | 401 | ya | Syahla |
| `POST /api/demo/reset` | — | `{ ok: true }` | — | ya | Syahla |
| `GET /api/sehat` | — | `{ ok: true }` | — | tidak | Syahla |
| `GET /api/dasbor` | — | `{ omzet_hari_ini, jumlah_transaksi_hari_ini, stok_menipis: Produk[], aksi_menunggu: number }` | — | ya | Syahla |
| `GET /api/laporan` | — | `{ id, periode_mulai, periode_selesai, dibuat_pada }[]` (terbaru dulu) | — | ya | Syahla |
| `GET /api/laporan/{id}` | — | `{ id, periode_mulai, periode_selesai, isi, dibuat_pada }` | 404 | ya | Syahla |
| `GET /api/agen/run` | — | `{ id, perintah, status, dibuat_pada, keputusan: 'disetujui' \| 'ditolak' \| null }[]` (terbaru dulu, maks 50) | — | ya | Naira |

Catatan:

- "Hari ini" di `/api/dasbor` dihitung menurut WIB. `stok_menipis` berisi produk dengan stok < stok_minimum.
- `run_id` dibuat browser dengan `crypto.randomUUID()`. `lanjutan: true` untuk melanjutkan percakapan di run lama.
- Frontend membaca kemajuan agen dengan polling `GET /api/agen/run/{id}` setiap 1 detik sampai status bukan `berjalan`.
- Batas run: 12 langkah, timeout 30 detik per panggilan Gemini.

## 8. Login pemilik

- Supabase hanya dipakai sebagai database. Login ditangani backend sendiri (tanpa Supabase Auth).
- `POST /api/auth/login` mencocokkan password dengan hash bcrypt di tabel `pengguna`, lalu memasang cookie httpOnly `sesi` berisi JWT (PyJWT, `SESSION_SECRET`, 7 hari, SameSite=Lax, Secure di production).
- Karena browser hanya bicara ke domain frontend, cookie ini cookie domain sendiri, bukan cookie pihak ketiga.
- `frontend/src/proxy.ts` (Next.js 16, dulu `middleware.ts`) cukup mengecek cookie `sesi` ada. Pemeriksaan sungguhan dilakukan backend lewat dependency `butuh_pemilik`.
- Akun pemilik demo untuk juri dibuat oleh `scripts/seed.py`.

## 9. Tanda tangan fungsi data

Syahla membuat fungsi-fungsi ini, Naira memanggilnya dari tool. Error dilempar sebagai kelas di `app/errors.py`.

```python
# backend/app/db/produk.py
ambil_stok(produk_ids: list[str] | None = None) -> list[Produk]
ubah_harga_jual(produk_id: str, harga_baru: int) -> Produk
terima_barang(produk_id: str, jumlah: int) -> Produk
    # stok +, jumlah harus > 0, kalau tidak ValidasiGagal('Jumlah harus lebih dari 0')

# backend/app/db/agen.py  (milik Naira, dipakai Syahla di S4)
ambil_aksi(aksi_id: str) -> AksiTertunda

# backend/app/db/transaksi.py
buat_transaksi(items: list[ItemKeranjang], metode: Literal['tunai', 'non_tunai'], uang_diterima: int) -> dict
    # { nomor_struk, total, kembalian }, gagal dengan StokTidakCukup atau UangKurang
ambil_struk(nomor: str) -> dict | None          # bentuk StrukLengkap
ringkas_penjualan(mulai: str, selesai: str) -> list[dict]
    # { produk_id, nama, terjual, omzet, laba_kotor }

# backend/app/db/supplier.py
harga_supplier(produk_id: str) -> list[dict]
    # { supplier_id, nama, harga_beli, minimal_order }, urut termurah

# backend/app/db/pesanan.py
simpan_draft_pesanan(run_id: str, supplier_id: str, items: list[ItemPesanan]) -> dict   # { id, total }
tandai_pesanan_dikirim(pesanan_id: str) -> None

# backend/app/db/laporan.py
simpan_laporan(run_id: str, mulai: str, selesai: str, isi: str) -> dict   # { id }

# backend/app/email.py
kirim_email_pesanan(pesanan_id: str) -> dict   # { terkirim: True }

# backend/app/persetujuan.py
setujui_aksi(aksi_id: str, argumen_ubahan: dict | None = None) -> dict   # { status: 'disetujui' }
tolak_aksi(aksi_id: str, alasan: str) -> dict                            # { status: 'ditolak' }

# backend/app/agen/runner.py  (milik Naira, dipakai persetujuan.py)
jalankan_run(run_id: str, pesan: str, lanjutan: bool, model: ModelAgen | None = None) -> StatusRun
lanjutkan_run(run_id: str, hasil: dict, model: ModelAgen | None = None) -> StatusRun
    # hasil = { tool, disetujui: bool, hasil?, alasan? }
```

## 10. Error

| Kelas (`app/errors.py`) | HTTP | Contoh pesan |
|---|---|---|
| `StokTidakCukup(nama)` | 409 | `Stok tidak cukup: Telur Ayam` |
| `UangKurang` | 400 | `Uang kurang` |
| `ValidasiGagal(pesan)` | 400 | `Validasi: jumlah harus lebih dari 0` |
| `SudahDiputuskan` | 409 | `Sudah diputuskan` |
| `TidakDitemukan(pesan)` | 404 | `Struk tidak ditemukan` |
| belum login | 401 | `Silakan masuk dulu` |
| error lain | 500 | `Terjadi kesalahan di server` |

## 11. Environment variable

`backend/.env`:

| Nama | Isi |
|---|---|
| `DATABASE_URL` | `postgresql+psycopg://postgres.<ref>:<password>@<host-session-pooler>:5432/postgres` (proyek utama) |
| `DATABASE_URL_TEST` | proyek Supabase kedua khusus tes, atau Postgres lokal dari `docker-compose.yml` |
| `GEMINI_API_KEY` | kunci Gemini API |
| `GEMINI_MODEL` | model Flash terbaru dari dokumentasi Google |
| `RESEND_API_KEY`, `EMAIL_PENGIRIM`, `EMAIL_SUPPLIER_TIRUAN` | email |
| `SESSION_SECRET` | string acak panjang |

`frontend/.env.local`:

| Nama | Isi |
|---|---|
| `BACKEND_URL` | `http://localhost:8000` di laptop, URL backend production di Vercel |

## 12. Deploy

- **Frontend:** Vercel, Root Directory `frontend`.
- **Database:** Supabase. Proyek gratis bisa dijeda kalau lama tidak dipakai. Pastikan ada aktivitas rutin sampai 19 Januari 2027 dan cek statusnya sebelum presentasi.
- **Backend Python:** diputuskan Syahla dan Isam paling lambat 23 Desember. Syarat: tidak tidur atau cold start lama saat demo live, hidup sampai 19 Januari 2027, gratis atau murah, bisa menjalankan proses yang terus hidup (untuk BackgroundTasks). Kandidat yang perlu dicek harga dan batas gratisnya: Railway, Render (layanan gratisnya bisa tidur), Fly.io.
- **Pilihan final backend:** _(isi di sini)_
