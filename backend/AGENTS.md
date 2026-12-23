# AGENTS.md (backend)

Berlaku untuk semua file di `backend/`. Baca juga `AGENTS.md` di root (aturan bersama).
Untuk `backend/app/agen/`, ada aturan tambahan di `backend/app/agen/AGENTS.md`.

Pemilik: Syahla (API, database, persetujuan, email), Isam (`scripts/`, `migrations/`). Folder `app/agen/` dan `app/db/agen.py` milik Naira: jangan diubah dari sini.

Dokumen: `docs/kontrak.md`, `docs/prd-backend.md`, `docs/spec-backend.md`.

## Stack

Python 3.12, FastAPI, SQLAlchemy 2 (**Core**, bukan ORM), psycopg 3, Pydantic, Supabase Postgres, PyJWT + bcrypt, Resend, pytest. Versi dikunci di `requirements.txt`.

Yang **tidak** dipakai: `supabase-py`, Supabase Auth, SQLAlchemy ORM (`declarative_base`, `Session.query`), `async def`, Alembic.

## Perintah

```bash
cd backend
source .venv/bin/activate              # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
pytest                                  # semua tes
pytest tests/db/test_transaksi.py       # satu file
pytest -k rebutan                       # tes tertentu
```

## Lapisan (arah panggilan satu jalur)

```
routers/  →  persetujuan.py / db/  →  database.py
```

- `routers/`: hanya HTTP (baca request, panggil fungsi, kembalikan respons). Tidak ada SQL.
- `db/`: query database. Tidak boleh `HTTPException`, tidak tahu soal request/response.
- Error domain dilempar dengan kelas di `app/errors.py`, diubah ke HTTP di `main.py`.
- Semua respons error berbentuk `{ "error": "pesan" }`.

## Aturan kode

- Fungsi sinkron (`def`), bukan `async def`.
- Type hint di semua fungsi publik.
- Query SQL **selalu** berparameter: `text("... WHERE id = :id")` + `{"id": ...}`. Dilarang f-string atau penggabungan string untuk SQL.
- Semua yang mengubah lebih dari satu baris atau tabel dijalankan dalam satu transaksi (`with engine.begin() as conn:`).
- Konfigurasi hanya dibaca di `app/config.py`. File lain tidak memanggil `os.environ` langsung.
- Tipe bersama hanya di `app/schemas.py`. Kalau berubah, `frontend/src/lib/types.ts` juga harus berubah: **jangan diubah dari sini**, beri tahu pengguna.

## Database

- Skema hanya lewat file SQL di `migrations/`. File yang sudah dijalankan jangan diedit, buat file baru (`002_...sql`).
- Tipe kolom: `uuid` (`gen_random_uuid()`), uang `integer`, waktu `timestamptz`, JSON `jsonb`.
- RLS dinyalakan di setiap tabel baru.
- Stok aman dan kunci persetujuan ikuti persis `docs/kontrak.md` bagian 5. Jangan diganti dengan cek di Python (`if stok >= jumlah` lalu `UPDATE`), karena itu tidak aman saat dua request bersamaan.

## Tes

- Lokasi `tests/`, mencerminkan `app/` dan `scripts/`. Nama file `test_<modul>.py`.
- Database tes hanya `DATABASE_URL_TEST`. Jangan pernah menjalankan tes ke `DATABASE_URL`.
- Email (`kirim_email_pesanan`) dan `lanjutkan_run` dipalsukan dengan `monkeypatch` atau `unittest.mock`.
- Tes rebutan (dua transaksi, setujui dua kali) memakai `concurrent.futures.ThreadPoolExecutor`.
- Tes endpoint memakai `fastapi.testclient.TestClient`.

## Tugas

Kerjakan berurutan. Setiap tugas: tulis tes yang gagal → jalankan, pastikan FAIL → tulis kode → tes PASS → commit → centang checkbox di sini dan di dokumen rencana. ID dalam kurung merujuk ke `docs/prd-backend.md`.

Bergantung pada: Isam untuk skema dan data seed, Naira untuk `lanjutkan_run` dan `ambil_aksi` (S4). Dipakai oleh: Haykal (semua endpoint kecuali `/api/agen/*`), Naira (fungsi data di `docs/kontrak.md` bagian 9, mulai 27 Des).

### I2: Skema dan data sintetis (Isam + Syahla, 22–23 Des)

File: `migrations/001_skema.sql`, `scripts/data_seed.py`, `scripts/seed.py`. Tes: `tests/scripts/test_data_seed.py`.

```python
buat_data_seed(benih: int) -> dict   # { produk, supplier, harga_supplier, transaksi, item_transaksi, pengguna }
```

- [ ] Tes wajib:
  ```python
  def test_benih_sama_data_sama():
      assert buat_data_seed(42) == buat_data_seed(42)

  def test_isi_sesuai_skenario_demo():
      d = buat_data_seed(42)
      assert len(d["produk"]) == 25
      assert len(d["supplier"]) == 3
      assert all(p["stok"] >= 0 for p in d["produk"])
      telur = next(p for p in d["produk"] if p["nama"] == "Telur Ayam")
      assert telur["stok"] < telur["stok_minimum"]          # supaya agen pasti menyarankan restok telur
      assert len({t["dibuat_pada"][:10] for t in d["transaksi"]}) == 28   # 4 minggu
  ```
- [ ] `data_seed.py` (BE-10 s.d. BE-13): pakai `random.Random(benih)`, bukan `random.random()` global. Nama barang warung asli (telur, gula, minyak, beras, mi instan, kopi sachet, ...), nama supplier fiktif, ID uuid dibuat dari pengacak yang sama supaya tetap deterministik.
- [ ] `001_skema.sql` (BE-03): 12 tabel di `docs/kontrak.md` bagian 5, `ENABLE ROW LEVEL SECURITY` di setiap tabel. Jalankan di SQL Editor Supabase (proyek utama dan proyek tes).
- [ ] `seed.py` (BE-14): kosongkan tabel, isi `buat_data_seed(42)`, buat akun demo kasir dan pemilik dengan kolom `peran` (password di-hash bcrypt, nilainya dari env `PASSWORD_DEMO_KASIR` dan `PASSWORD_DEMO_PEMILIK`, bukan ditulis di kode). Jalankan `python -m scripts.seed`, cek di dasbor Supabase ada 25 produk.
- [ ] Commit `feat: skema dan data sintetis untuk demo`.

### S1: Fondasi dan deploy pertama (Syahla, 22–23 Des)

File: `app/config.py`, `app/database.py`, `app/errors.py`, `app/schemas.py`, `app/format.py`, `app/main.py`, `tests/conftest.py`. Tes: `tests/test_format.py`, `tests/test_sehat.py` (sudah ada).

- [ ] Tes `format.py`:
  ```python
  assert format_rupiah(1850000) == "Rp1.850.000"
  assert format_rupiah(0) == "Rp0"
  assert format_tanggal_wib("2026-12-31T17:30:00Z") == "1 Jan 2027, 00.30"
  ```
- [ ] `schemas.py`: salin persis dari `docs/kontrak.md` bagian 6.
- [ ] `errors.py` + handler di `main.py` (BE-02): semua error jadi `{ "error": "pesan" }`, validasi Pydantic jadi 400, error tak terduga jadi 500 `Terjadi kesalahan di server`.
- [ ] `database.py` (BE-04): engine dari `DATABASE_URL` (Session pooler), helper transaksi.
- [ ] `conftest.py`: pakai `DATABASE_URL_TEST`, jalankan skema + `buat_data_seed(42)` sebelum tes. **Tolak jalan** kalau `DATABASE_URL_TEST` sama dengan `DATABASE_URL`.
- [ ] Deploy (BE-06): pilih hosting backend bersama Isam, catat di `docs/kontrak.md` bagian 12, isi env, hubungkan repo ke Vercel (Root Directory `frontend`, env `BACKEND_URL`). Selesai kalau halaman di `.vercel.app` bisa membuka `/api/sehat` dari backend production.
- [ ] Commit `chore: fondasi backend dan deploy pertama`.

### S2: Transaksi kasir (Syahla, 24–26 Des)

File: `app/db/transaksi.py`, `app/db/produk.py` (bagian `ambil_stok`), `app/routers/transaksi.py`, `app/routers/produk.py`. Tes: `tests/db/test_transaksi.py`.

```python
buat_transaksi(items: list[ItemKeranjang], metode: Literal['tunai', 'non_tunai'], uang_diterima: int) -> dict
ambil_struk(nomor: str) -> dict | None
```

- [ ] Tes wajib:
  - Stok berkurang, total dan kembalian benar.
  - **Dua transaksi berebut stok terakhir** (pakai `ThreadPoolExecutor`): tepat satu berhasil, satu `StokTidakCukup`, stok akhir 0.
  - Tunai dengan uang kurang → `UangKurang`.
  - Jumlah ≤ 0 atau produk tidak ada → `ValidasiGagal`.
  - Nomor struk `TRX-YYYYMMDD-0001`, urut per hari WIB.
- [ ] Logika stok aman persis seperti `docs/kontrak.md` bagian 5 (BE-21 s.d. BE-24): satu transaksi database, `UPDATE ... WHERE stok >= :jumlah`, cek baris yang berubah, simpan harga jual dan harga beli saat itu.
- [ ] Endpoint (BE-20, BE-25): `GET /api/produk`, `POST /api/transaksi` (409 untuk stok), `GET /api/struk/{nomor}` (404).
- [ ] Commit `feat: transaksi kasir dengan stok aman`.

### S3: Fungsi data untuk agen dan supplier tiruan (Syahla, 26–28 Des)

File: `app/db/produk.py`, `supplier.py`, `pesanan.py`, `laporan.py`, `app/routers/supplier_tiruan.py`, `app/routers/produk.py` (terima), `app/routers/dasbor.py`, `app/routers/laporan.py`. Tes: satu file per modul di `tests/db/`.

- [ ] Tes wajib:
  - `ringkas_penjualan`: Telur Ayam terjual > 0, `laba_kotor == omzet − modal`.
  - `harga_supplier(TELUR)`: 3 baris, urut termurah.
  - `simpan_draft_pesanan`: 10 × 28.000 → total 280.000.
  - `terima_barang(TELUR, 0)` → `ValidasiGagal('Jumlah harus lebih dari 0')`.
- [ ] Semua fungsi di `docs/kontrak.md` bagian 9 (BE-30 s.d. BE-34). Tanda tangan jangan diubah: Naira sudah memakai versi palsunya.
- [ ] Endpoint (BE-35 s.d. BE-37): `GET /api/supplier-tiruan/harga`, `POST /api/produk/{id}/terima`, `GET /api/dasbor`, `GET /api/laporan`, `GET /api/laporan/{id}`.
- [ ] Kabari Naira di grup begitu fungsi asli siap (target 27 Des).
- [ ] Commit `feat: fungsi data untuk tool agen`.

### S4: Gerbang persetujuan dan email (Syahla, 29 Des – 1 Jan)

File: `app/persetujuan.py`, `app/email.py`, `app/routers/aksi.py`. Tes: `tests/test_persetujuan.py`.

```python
setujui_aksi(aksi_id: str, argumen_ubahan: dict | None = None) -> dict   # { status: 'disetujui' }
tolak_aksi(aksi_id: str, alasan: str) -> dict                            # { status: 'ditolak' }
```

- [ ] Tes wajib (`kirim_email_pesanan` dan `lanjutkan_run` dipalsukan):
  - **Setujui dua kali bersamaan**: tepat satu berhasil, satu `SudahDiputuskan`, email dipanggil **sekali**.
  - Argumen ubahan jumlah 0 → `ValidasiGagal`, status aksi tetap `menunggu`.
  - Tolak → `lanjutkan_run(run_id, { tool: 'kirim_pesanan', disetujui: False, alasan: 'Terlalu mahal' })`.
- [ ] Urutan di `setujui_aksi` (BE-40 s.d. BE-46): validasi dulu → kunci (`UPDATE ... WHERE status = 'menunggu'`) → jalankan aksi (`kirim_email_pesanan` + `tandai_pesanan_dikirim`, atau `ubah_harga_jual`) → `lanjutkan_run`.
- [ ] `email.py` (BE-44): Resend, tabel barang/jumlah/harga/total pakai `format_rupiah`, ke `EMAIL_SUPPLIER_TIRUAN`.
- [ ] Endpoint: `POST /api/aksi/{id}/setujui` (400, 409), `POST /api/aksi/{id}/tolak` (409).
- [ ] Commit `feat: eksekusi aksi setelah persetujuan`.

### S5a: Login dan peran (Syahla, 28 Des, setelah S3)

Dikerjakan sebelum S4, karena layar kasir dan admin bergantung pada login.

File: `app/auth.py`, `app/routers/auth.py`, `app/routers/produk.py`. Tes: `tests/test_auth.py`.

- [ ] Tes wajib: login benar → cookie `sesi`; password salah → 401; endpoint selain `publik` tanpa cookie → 401; kasir memanggil endpoint khusus pemilik → 403 `Khusus pemilik`; `GET /api/produk` sebagai kasir → `harga_beli_terakhir` `null`, sebagai pemilik → terisi.
- [ ] Login (BE-50 s.d. BE-52, BE-54) sesuai `docs/kontrak.md` bagian 8. Pasang `butuh_login` di endpoint `kasir + pemilik` dan `butuh_pemilik` di endpoint `pemilik`, termasuk router agen (koordinasi dengan Naira). Endpoint yang dibuat di S4 langsung memakai `butuh_pemilik`.
- [ ] Commit `feat: login dengan peran kasir dan pemilik`.

### S5b: Reset demo (Syahla, 2 Jan)

File: `app/routers/demo.py`.

- [ ] `POST /api/demo/reset` (BE-53): kosongkan tabel, isi ulang `buat_data_seed(42)`.
- [ ] Commit `feat: reset data demo`.

### X1: Uji alur lengkap (2–3 Jan, semua orang)

Di link Vercel: transaksi + struk, stok dan omzet berubah, restok sampai email masuk ke inbox supplier tiruan, Setujui dua kali cepat = satu email, `/admin` dan `/kasir` tanpa login diarahkan ke `/login`, akun kasir tidak bisa membuka admin, kedua akun demo juri bisa masuk, `pytest` lulus.

## Dilarang di backend

- Menulis kode frontend atau file `.ts`/`.tsx`.
- Mengubah `app/agen/` atau `app/db/agen.py` (milik Naira).
- Menjalankan aksi `kirim_pesanan` / `ubah_harga_jual` di luar `persetujuan.py`.
- Membuat endpoint yang tidak ada di `docs/kontrak.md` tanpa usulan kontrak dulu.
- Mengembalikan detail error internal (stack trace, query SQL) ke klien.
