# AGENTS.md (backend)

Berlaku untuk semua file di `backend/`. Baca juga `AGENTS.md` di root (aturan bersama).
Untuk `backend/app/agen/`, ada aturan tambahan di `backend/app/agen/AGENTS.md`.

Pemilik: Syahla (API, database, persetujuan, email), Isam (`scripts/`, `migrations/`, tugas S6). Folder `app/agen/` dan `app/db/agen.py` milik Naira: jangan diubah dari sini.

**Istilah:** di layar dan proposal, AI disebut **Asisten** dan pedagang besar disebut **Agen**. Di kode, AI memakai nama `agen` dan pedagang besar memakai nama `penyalur`. Lihat `docs/kontrak.md` bagian 0.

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

## Isolasi data

Aturan lengkap: `docs/kontrak.md` bagian 5. Pola yang dipakai di semua endpoint:

```python
@router.get("/api/laporan/{id}")
def baca_laporan(id: str, sesi: Sesi = Depends(butuh_pemilik)):   # butuh_penyalur untuk data Agen
    return ambil_laporan(sesi.warung_id, id)      # warung_id dari sesi, bukan dari request
```

- Argumen pertama fungsi `db/` adalah `warung_id`, dan setiap `SELECT` / `UPDATE` / `DELETE` memuat `warung_id = :warung_id`.
- Fungsi data Agen menerima `penyalur_id` dari `sesi.penyalur_id`, dengan aturan yang sama.
- Tabel anak (`item_transaksi`, `langkah_agen`) selalu di-`JOIN` ke induknya untuk dicek.
- Baris tidak ketemu di warung ini → `TidakDitemukan` (404).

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

Bergantung pada: Isam untuk skema dan data seed, Naira untuk `lanjutkan_run` dan `ambil_aksi` (S4). Dipakai oleh: Haykal (semua endpoint kecuali `/api/agen/*`), Naira (fungsi data di `docs/kontrak.md` bagian 9, mulai 28 Des).

### I2: Skema dan data demo (Isam + Syahla, 22–24 Des, lapis 1)

File: `migrations/001_skema.sql`, `scripts/data_seed.py`, `scripts/seed.py`. Tes: `tests/scripts/test_data_seed.py`.

```python
buat_data_seed(benih: int) -> dict
# { wilayah, katalog_barang, warung, produk, transaksi, item_transaksi,
#   penyalur, wilayah_penyalur, harga_penyalur, pengguna }
```

- [x] Tes wajib:
  ```python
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
      assert telur["stok"] < telur["stok_minimum"]          # supaya Asisten pasti menyarankan restok telur
      assert len({t["dibuat_pada"][:10] for t in d["transaksi"]}) == 28   # 4 minggu
      assert len(d["penyalur"]) == 5
      assert sum(p["status"] == "menunggu" for p in d["penyalur"]) == 1

  def test_termurah_per_kg_bukan_total_termurah():
      # 30 kg telur, hanya Agen terverifikasi yang melayani wilayah warung demo
      tawaran = tawaran_telur(buat_data_seed(42), jumlah=30)   # helper di file tes
      assert min(tawaran, key=lambda t: t["harga"]) != min(tawaran, key=lambda t: t["total"])
  ```
- [x] `data_seed.py` (BE-10 s.d. BE-15): pakai `random.Random(benih)`, bukan `random.random()` global. Isi sesuai `docs/kontrak.md` bagian 13. Nama Agen, telepon, NIB, dan wilayah fiktif. ID uuid dibuat dari pengacak yang sama supaya tetap deterministik, termasuk enam karakter akhir nomor struk.
- [x] `001_skema.sql` (BE-03): 17 tabel di `docs/kontrak.md` bagian 5, `CHECK` peran di `pengguna`, index di semua `warung_id` dan `penyalur_id`, `ENABLE ROW LEVEL SECURITY` di setiap tabel. Jalankan di SQL Editor Supabase (proyek utama dan proyek tes).
- [x] `seed.py` (BE-14): isi ulang data demo dengan `buat_data_seed(42)` tanpa menyentuh warung dan Agen lain, buat akun pemilik, kasir, penyalur, dan pengelola (password di-hash bcrypt, nilainya dari env, bukan ditulis di kode). Jalankan `python -m scripts.seed`.
- [x] Commit `feat: skema dan data demo`.

### S1: Fondasi dan deploy pertama (Syahla, 22–23 Des)

File: `app/config.py`, `app/database.py`, `app/errors.py`, `app/schemas.py`, `app/format.py`, `app/main.py`, `tests/conftest.py`. Tes: `tests/test_format.py`, `tests/test_sehat.py` (sudah ada).

- [x] Tes `format.py`:
  ```python
  assert format_rupiah(1850000) == "Rp1.850.000"
  assert format_rupiah(0) == "Rp0"
  assert format_tanggal_wib("2026-12-31T17:30:00Z") == "1 Jan 2027, 00.30"
  ```
- [ ] `schemas.py`: salin persis dari `docs/kontrak.md` bagian 6.
- [x] `errors.py` + handler di `main.py` (BE-02): semua error jadi `{ "error": "pesan" }`, validasi Pydantic jadi 400, error tak terduga jadi 500 `Terjadi kesalahan di server`.
- [x] `database.py` (BE-04): engine dari `DATABASE_URL` (Session pooler), helper transaksi.
- [x] `conftest.py`: pakai `DATABASE_URL_TEST`, jalankan skema + `buat_data_seed(42)` sebelum tes. Sediakan fixture `warung_a` (warung demo) dan `warung_b` (dibuat lewat `daftar_warung`) untuk tes isolasi. **Tolak jalan** kalau `DATABASE_URL_TEST` sama dengan `DATABASE_URL`.
- [ ] Deploy (BE-06): pilih hosting backend bersama Isam, catat di `docs/kontrak.md` bagian 12, isi env, hubungkan repo ke Vercel (Root Directory `frontend`, env `BACKEND_URL`). Selesai kalau halaman di `.vercel.app` bisa membuka `/api/sehat` dari backend production.
- [ ] Commit `chore: fondasi backend dan deploy pertama`.

### S5a: Login empat peran, daftar warung, dan isolasi (Syahla, 24 Des, setelah S1)

Dikerjakan **sebelum S2**, karena semua endpoint butuh `warung_id` dari sesi.

File: `app/auth.py`, `app/routers/auth.py`, `app/db/warung.py`, `app/db/pengguna.py` (`cari_pengguna`). Tes: `tests/test_auth.py`, `tests/db/test_warung.py`, `tests/test_isolasi.py`.

- [x] Tes wajib: login benar → cookie `sesi`; password salah → 401; endpoint selain `publik` tanpa cookie → 401; kasir memanggil endpoint khusus pemilik → 403 `Khusus pemilik`; `GET /api/produk` sebagai kasir → `harga_beli_terakhir` `null`, sebagai pemilik → terisi (dua tes `GET /api/produk` ini dilengkapi di S2).
- [x] Tes wajib daftar: berhasil → 201 + cookie, warung baru kosong; email sudah dipakai → 409 dan **tidak** ada baris `warung` yang tertinggal; password < 8 karakter → 400; `warung_id` yang disisipkan di body diabaikan.
- [x] Buat kerangka `tests/test_isolasi.py`: satu tes per endpoint yang memakai ID. Login sebagai warung B, minta data warung A, harus 404. Setiap tugas berikutnya menambah tesnya di sini.
- [x] Login untuk keempat peran (BE-50 s.d. BE-52, BE-54) dan daftar warung (BE-60 s.d. BE-62) sesuai `docs/kontrak.md` bagian 8. Buat lima dependency (`butuh_login`, `butuh_warung`, `butuh_pemilik`, `butuh_penyalur`, `butuh_pengelola`). Router agen memakai `butuh_pemilik` (koordinasi dengan Naira). Endpoint yang dibuat setelah ini langsung memakai salah satunya.
- [x] `GET /api/wilayah` (publik) untuk pilihan wilayah di form daftar.
- [x] Commit `feat: login, daftar warung, dan isolasi data`.

### S2: Transaksi kasir (Syahla, 25–26 Des, setelah S5a, lapis 1)

File: `app/db/transaksi.py`, `app/db/produk.py` (bagian `ambil_stok`), `app/routers/transaksi.py`, `app/routers/produk.py`. Tes: `tests/db/test_transaksi.py`.

```python
buat_transaksi(warung_id: str, items: list[ItemKeranjang], metode: Literal['tunai', 'non_tunai'], uang_diterima: int) -> dict
ambil_struk(nomor: str) -> dict | None
```

- [x] Tes wajib:
  - Stok berkurang, total dan kembalian benar.
  - **Dua transaksi berebut stok terakhir** (pakai `ThreadPoolExecutor`): tepat satu berhasil, satu `StokTidakCukup`, stok akhir 0.
  - Tunai dengan uang kurang → `UangKurang`.
  - Jumlah ≤ 0 atau produk tidak ada → `ValidasiGagal`.
  - Nomor struk cocok dengan `^TRX-\d{8}-\d{4}-[A-Z0-9]{6}$`, urutannya per warung per hari WIB.
  - Warung B menjual barang warung A → `ValidasiGagal`, stok warung A tidak berubah.
- [x] Logika stok aman persis seperti `docs/kontrak.md` bagian 5 (BE-21 s.d. BE-24): satu transaksi database, `UPDATE ... WHERE stok >= :jumlah`, cek baris yang berubah, simpan harga jual dan harga beli saat itu.
- [x] Endpoint (BE-20, BE-25): `GET /api/produk`, `POST /api/transaksi` (409 untuk stok), `GET /api/struk/{nomor}` (404, isi termasuk `nama_warung`).
- [x] Commit `feat: transaksi kasir dengan stok aman`.

### S3: Data untuk Asisten dan perbandingan Agen (Syahla, 27–28 Des, lapis 1)

File: `app/db/produk.py`, `banding.py`, `pesanan.py`, `laporan.py`, `app/routers/penyalur.py` (`GET /api/penyalur`, `POST /api/penyalur/banding`), `app/routers/produk.py` (terima), `app/routers/dasbor.py`, `app/routers/laporan.py`. Tes: satu file per modul di `tests/db/`.

- [x] Tes wajib:
  - `ringkas_penjualan`: Telur Ayam terjual > 0, `laba_kotor == omzet − modal`.
  - `bandingkan_penyalur(WARUNG_DEMO, [telur 30])`: 3 Agen, urut **total** termurah, `total == subtotal + ongkir`.
  - Agen yang `menunggu`, `ditolak`, nonaktif, atau tidak melayani wilayah warung **tidak pernah** muncul.
  - Jumlah di bawah minimal order → `jumlah_pesan` naik ke minimal order. Barang yang tidak dijual masuk `tidak_tersedia`, dan Agen yang lebih lengkap diurutkan lebih dulu.
  - `simpan_draft_pesanan`: harga dan ongkir diambil server dari database, bukan dari argumen. Total + ongkir melebihi budget → `ValidasiGagal`. Agen tidak layak → `TidakDitemukan`.
  - `terima_barang(WARUNG_DEMO, TELUR, 0)` → `ValidasiGagal('Jumlah harus lebih dari 0')`.
  - Isolasi: data warung B tidak memuat data warung A.
- [x] Fungsi Syahla di `docs/kontrak.md` bagian 9 (BE-30 s.d. BE-35). Tanda tangan jangan diubah: Naira sudah memakai versi palsunya.
- [x] Endpoint (BE-35 s.d. BE-37): `GET /api/penyalur`, `POST /api/penyalur/banding`, `POST /api/produk/{id}/terima`, `GET /api/dasbor`, `GET /api/laporan`, `GET /api/laporan/{id}`.
- [x] Kabari Naira di grup begitu fungsi asli siap (target 28 Des).
- [x] Commit `feat: fungsi data dan perbandingan agen`.

### S6: Barang, Agen, pengelola, dan unggah Excel (Isam, 25 Des – 2 Jan, direview Syahla)

Kerjakan berurutan. Lapis 2 dan 3 boleh dipotong sesuai titik cek. `db/produk.py`, `routers/penyalur.py`, dan `routers/auth.py` juga diisi Syahla: selalu `git pull` dulu, dan tambahkan fungsi baru tanpa mengubah yang sudah ada. Setiap endpoint yang memakai ID ditambah ke `tests/test_isolasi.py`.

- [x] **S6a barang dan katalog (25–26 Des, lapis 1, BE-70 s.d. BE-72, BE-80):** `GET /api/katalog`, `POST`, `PUT`, `DELETE /api/produk`. File: `app/db/katalog.py`, `app/db/produk.py`, `app/routers/katalog.py`, `app/routers/produk.py`. Tes: angka negatif → 400; barang katalog yang sama dua kali → 409; barang yang pernah dihapus aktif lagi saat ditambah; `PUT` tidak mengubah stok; struk lama barang yang dihapus tetap bisa dibuka; barang warung lain → 404; kasir → 403.
- [ ] **S6b Agen (27–28 Des, lapis 2, BE-90 s.d. BE-93):** `POST /api/auth/daftar-agen` dan semua `/api/penyalur/saya*` selain template dan unggahan. File: `app/db/penyalur.py`, `app/routers/penyalur.py`, `app/routers/auth.py`. Tes: Agen baru berstatus `menunggu` dan tidak muncul di `banding`; ganti `nama` atau `nib` → kembali `menunggu`, ganti harga atau telepon → tidak; harga ≤ 0 → 400; Agen A tidak bisa membaca atau mengubah harga Agen B.
- [ ] **S6c pengelola (29–30 Des, lapis 2, BE-81, BE-94, BE-95):** `/api/pengelola/penyalur*` (tanpa `aktif`), `POST` dan `PUT /api/katalog`. File: `app/db/pengelola.py`, `app/routers/pengelola.py`, `app/routers/katalog.py`. Tes: setelah disetujui Agen muncul di `banding`; menolak tanpa alasan → 400; pemilik, kasir, dan Agen → 403; pengelola memanggil `/api/dasbor`, `/api/laporan`, `/api/produk`, `/api/agen/run` → 403.
- [ ] **S6d unggah Excel milik Agen sendiri (31 Des – 1 Jan, lapis 3, BE-96 s.d. BE-98, BE-100):** aturan lengkap di `docs/kontrak.md` bagian 5, *Unggah harga dari Excel*. File: `app/excel.py`, `app/db/unggahan.py`, `app/routers/unggahan.py`. `kenali_kolom` dan `cocokkan_nama` milik Naira dipalsukan di tes. Tes:
  - Excel dengan judul "Nm Brg", "Hrg Jual" di baris ke-3 (setelah nama toko) terbaca benar memakai pemetaan palsu.
  - Judul persis template → `kenali_kolom` **tidak** dipanggil.
  - `contoh_untuk_ai` tidak memuat satu pun harga, termasuk yang tertulis `Rp28.000`.
  - `28000`, `28.000`, `Rp 28.000` → 28000. `28,5`, `28rb`, negatif, kosong → baris `salah`.
  - Satuan beda → `salah`. Kolom satuan tidak ada → `perlu_dicek`. Minimal order kosong → 1.
  - `kenali_kolom` mengembalikan `None` → 201 dengan `pemetaan: null` dan `baris: []`, lalu `PUT .../kolom` mengisi barisnya.
  - Ganti kolom harga → harga berubah, `cocokkan_nama` tidak dipanggil lagi.
  - > 200 baris, > 20 kolom, atau bukan `.xlsx` → 400. Unggah saja tidak mengubah `harga_penyalur`. Harga yang disisipkan browser saat Simpan diabaikan. Simpan dua kali → 409.
- [ ] **S6e akun kasir dan nonaktif (1–2 Jan, lapis 3, BE-75, BE-99):** `GET`, `POST /api/pengguna`, dan endpoint `aktif` milik pengelola. File: `app/db/pengguna.py`, `app/routers/pengguna.py`, `app/routers/pengelola.py`. Tes: akun baru selalu `kasir` di warung pembuatnya; akun nonaktif ditolak walaupun cookie lamanya masih berlaku.
- [ ] Commit per bagian, misalnya `feat: barang dan katalog`, `feat: data agen`, `feat: verifikasi agen`.

### S4: Gerbang persetujuan dan email (Syahla, 29 Des – 1 Jan)

File: `app/persetujuan.py`, `app/email.py`, `app/routers/aksi.py`. Tes: `tests/test_persetujuan.py`.

```python
setujui_aksi(warung_id: str, aksi_id: str, jumlah: list[dict] | None = None) -> dict   # { status: 'disetujui' }
tolak_aksi(warung_id: str, aksi_id: str, alasan: str) -> dict                            # { status: 'ditolak' }
```

- [x] Tes wajib (`kirim_email_pesanan` dan `lanjutkan_run` dipalsukan):
  - **Setujui dua kali bersamaan**: tepat satu berhasil, satu `SudahDiputuskan`, email dipanggil **sekali**.
  - Jumlah diubah: subtotal dan total dihitung ulang server, harga dan ongkir tetap dari draft.
  - Agen tujuan sudah dinonaktifkan atau ditolak sejak draft dibuat → `ValidasiGagal`, aksi tetap `menunggu`, email tidak dipanggil.
  - Jumlah diubah jadi 0 → `ValidasiGagal`, status aksi tetap `menunggu`.
  - Pemilik warung B menyetujui atau menolak aksi warung A → `TidakDitemukan`, status tetap `menunggu`, email tidak dipanggil.
  - Tolak → `lanjutkan_run(warung_id, run_id, { tool: 'kirim_pesanan', disetujui: False, alasan: 'Terlalu mahal' })`.
- [x] Urutan di `setujui_aksi` (BE-40 s.d. BE-46): validasi dulu → kunci (`UPDATE ... WHERE status = 'menunggu'`) → jalankan aksi (`kirim_email_pesanan` + `tandai_pesanan_dikirim`, atau `ubah_harga_jual`) → `lanjutkan_run`.
- [x] `email.py` (BE-44): Resend, tabel barang/jumlah/harga/subtotal/ongkir/total pakai `format_rupiah`, selalu ke `EMAIL_PENYALUR_TIRUAN`, bukan ke email yang diketik Agen. Isi email memuat nama Agen dan email aslinya, nama warung, dan alamat kirim.
- [x] Endpoint: `POST /api/aksi/{id}/setujui` (400, 409), `POST /api/aksi/{id}/tolak` (409).
- [x] Commit `feat: eksekusi aksi setelah persetujuan`.

Catatan: 301 pytest passed. Pengujian persetujuan
dan email menggunakan mock. Integrasi fungsi asli
ambil_aksi dan lanjutkan_run menunggu Naira.

### S5b: Reset demo (Syahla, 2 Jan)

File: `app/routers/demo.py`.

- [x] `POST /api/demo/reset` (BE-53): dalam satu transaksi, kembalikan data warung demo, profil + status + wilayah + harga Agen demo, dan barang katalog seed ke `buat_data_seed(42)`. Baris `warung`, `penyalur`, dan `pengguna` demo tidak dihapus, supaya sesi login dan pesanan warung lain tetap berlaku.
- [x] Tes wajib: barang dan transaksi warung B serta harga Agen lain utuh setelah reset; Agen demo yang sempat ditolak kembali `terverifikasi`; pemilik warung B memanggil reset → 403 `Khusus warung demo`.
- [x] Commit `feat: reset data demo`.

**Catatan pengujian:** 9 tes S5b lulus.
Full pytest: 310 passed, termasuk tes isolasi
data, hak akses, dan rollback reset.

### X1: Uji alur lengkap (2–3 Jan, semua orang)

Di link Vercel: transaksi + struk, stok dan omzet berubah, restok sampai email masuk ke inbox `EMAIL_PENYALUR_TIRUAN`, Setujui dua kali cepat = satu email, `/admin` dan `/kasir` tanpa login diarahkan ke `/login`, akun kasir tidak bisa membuka admin, kedua akun demo juri bisa masuk, daftar warung baru → kosong → pilih barang dari katalog → jual, Agen baru → diverifikasi pengelola → muncul di perbandingan, data warung demo tidak terlihat dari warung baru, `pytest` lulus.

## Dilarang di backend

- Menulis kode frontend atau file `.ts`/`.tsx`.
- Mengubah `app/agen/` atau `app/db/agen.py` (milik Naira).
- Menulis query data warung tanpa `warung_id` atau data Agen tanpa `penyalur_id`, atau mengambil keduanya dari request.
- Menerima harga, ongkir, atau total dari browser atau AI saat membuat pesanan.
- Menjalankan aksi `kirim_pesanan` / `ubah_harga_jual` di luar `persetujuan.py`. (`ubah_produk` untuk form pemilik adalah fungsi terpisah dan tidak boleh dipanggil agen.)
- Membuat endpoint yang tidak ada di `docs/kontrak.md` tanpa usulan kontrak dulu.
- Mengembalikan detail error internal (stack trace, query SQL) ke klien.
