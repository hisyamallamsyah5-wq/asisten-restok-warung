# Spec Backend

Pemilik: Syahla (API, database, persetujuan, email), Isam (skema dan seed). Folder: `backend/` selain `app/agen/` dan `app/db/agen.py`. Tugas terkait: S1–S5, I2.

## Stack

| Bagian | Pilihan |
|---|---|
| Bahasa | Python 3.12 |
| Web framework | FastAPI + uvicorn |
| Akses database | SQLAlchemy 2 (Core, bukan ORM) + psycopg 3 |
| Database | Supabase Postgres (tanpa supabase-py, tanpa Supabase Auth) |
| Validasi data | Pydantic |
| Login | bcrypt + PyJWT, cookie httpOnly `sesi` |
| Email | Resend (SDK Python) |
| Tes | pytest + httpx (TestClient FastAPI) |
| Deploy | layanan backend Python yang dipilih Syahla + Isam (lihat `docs/kontrak.md` bagian 12) |

Versi dikunci dengan `==` di `requirements.txt`.

## Struktur dan lapisan

```
backend/app/
  main.py          buat FastAPI, include semua router, pasang handler error
  config.py        baca env (sekali, di satu tempat)
  database.py      engine + helper transaksi
  errors.py        kelas error domain
  schemas.py       tipe bersama (Pydantic)
  routers/         HTTP saja: baca request, panggil fungsi, kembalikan respons
  db/              query database
  persetujuan.py   setujui_aksi, tolak_aksi
  auth.py  email.py  format.py
```

Arah panggilan satu jalur: **routers → persetujuan / db → database**.

- Router tidak boleh berisi SQL.
- Fungsi `db/` tidak boleh tahu soal HTTP (tidak ada `HTTPException` di sana).
- Semua fungsi sinkron (`def`, bukan `async def`).

## Error

Fungsi domain melempar kelas dari `app/errors.py`. `main.py` mengubahnya menjadi respons HTTP dengan body `{ "error": "<pesan>" }`.

| Kelas | HTTP | Contoh pesan |
|---|---|---|
| `StokTidakCukup(nama)` | 409 | `Stok tidak cukup: Telur Ayam` |
| `UangKurang` | 400 | `Uang kurang` |
| `ValidasiGagal(pesan)` | 400 | `Validasi: jumlah harus lebih dari 0` |
| `SudahDiputuskan` | 409 | `Sudah diputuskan` |
| `TidakDitemukan(pesan)` | 404 | `Struk tidak ditemukan` |
| error validasi Pydantic | 400 | pesan dari field yang salah |
| belum login | 401 | `Silakan masuk dulu` |
| peran tidak boleh | 403 | `Khusus pemilik` |
| error lain | 500 | `Terjadi kesalahan di server` (detail hanya di log) |

Pesan error dalam Bahasa Indonesia, karena frontend menampilkannya apa adanya.

## Database

- Koneksi lewat `DATABASE_URL` (Session pooler Supabase).
- Skema di `migrations/001_skema.sql`, dijalankan lewat SQL Editor Supabase. Perubahan skema berikutnya jadi file baru (`002_...sql`), jangan mengedit file lama setelah dijalankan.
- RLS dinyalakan di semua tabel tanpa policy.
- Tipe kolom: uuid (`gen_random_uuid()`), uang `integer`, waktu `timestamptz`, JSON `jsonb`.
- Tabel: `produk`, `transaksi`, `item_transaksi`, `supplier`, `harga_supplier`, `pesanan_supplier`, `laporan`, `run_agen` (+ `riwayat jsonb`), `langkah_agen`, `aksi_tertunda`, `pengguna`, `penomoran_struk`.
- Query selalu pakai parameter (`text("... where id = :id")`, `{"id": ...}`). Jangan menyusun SQL dengan f-string.

### Transaksi kasir (stok aman)

Di `db/transaksi.py → buat_transaksi`, semuanya dalam **satu** transaksi database:

1. Gabungkan item dengan produk yang sama.
2. Untuk tiap item: `UPDATE produk SET stok = stok - :jumlah WHERE id = :id AND stok >= :jumlah`. Kalau baris yang berubah 0, rollback, lalu lempar `StokTidakCukup(nama)`.
3. Hitung total dari harga jual saat itu. Kalau tunai dan uang kurang, lempar `UangKurang`.
4. Ambil nomor struk dari `penomoran_struk` (`INSERT ... ON CONFLICT ... RETURNING`).
5. Simpan `transaksi` dan `item_transaksi` beserta `harga_jual_saat_itu` dan `harga_beli_saat_itu`.

### Persetujuan (sekali jalan)

Di `persetujuan.py → setujui_aksi`:

1. Validasi argumen ubahan dulu (jumlah > 0, barang ada). Kalau gagal, lempar `ValidasiGagal`, dan status tetap `menunggu`.
2. Kunci: `UPDATE aksi_tertunda SET status = 'disetujui', diputuskan_pada = now() WHERE id = :id AND status = 'menunggu'`. Kalau baris yang berubah 0, lempar `SudahDiputuskan`.
3. Jalankan aksinya: `kirim_email_pesanan` + `tandai_pesanan_dikirim`, atau `ubah_harga_jual`.
4. Panggil `lanjutkan_run` milik Naira.

`tolak_aksi` mengunci dengan cara yang sama (status `ditolak`, simpan alasan), lalu memanggil `lanjutkan_run(run_id, { tool, disetujui: False, alasan })`.

## Login

- `POST /api/auth/login`: cocokkan bcrypt di tabel `pengguna`, pasang cookie `sesi` (JWT berisi `email` dan `peran`, `SESSION_SECRET`, 7 hari, httpOnly, SameSite=Lax, Secure di production).
- Dependency `butuh_login` dipasang di endpoint dengan Akses `kasir + pemilik`, dan `butuh_pemilik` di endpoint dengan Akses `pemilik` (`docs/kontrak.md` bagian 7). Tanpa sesi: 401. Peran salah: 403.
- Router `GET /api/produk` mengosongkan `harga_beli_terakhir` kalau perannya kasir.
- Hanya login, struk, dan `/api/sehat` yang terbuka tanpa login. Tool agen memanggil fungsi `harga_supplier` langsung, jadi tidak terpengaruh.

## Endpoint

Daftar lengkap dan bentuk body/respons: `docs/kontrak.md` bagian 7. Router `agen.py` milik Naira, router lain milik Syahla.

## Fungsi yang dipakai Naira

Tanda tangan di `docs/kontrak.md` bagian 9. Sampai fungsi aslinya siap (27 Desember), Naira memakai versi palsu dengan tanda tangan yang sama. Jangan mengubah tanda tangan tanpa lewat proses *Mengubah kontrak*.

## Email

- `kirim_email_pesanan(pesanan_id)` mengirim tabel pesanan (barang, jumlah, harga, total via `format_rupiah`) ke `EMAIL_SUPPLIER_TIRUAN`.
- Di tes, email selalu dipalsukan (monkeypatch). Tes tidak boleh mengirim email sungguhan.

## Data seed (Isam)

- `scripts/data_seed.py → buat_data_seed(benih)`: deterministik dengan `random.Random(benih)`, 25 produk, 3 supplier fiktif, transaksi 28 hari, stok Telur Ayam di bawah minimum.
- `scripts/seed.py`: kosongkan tabel, isi `buat_data_seed(42)`, buat akun demo kasir dan pemilik.
- `POST /api/demo/reset` memanggil logika yang sama.

## Tes

- Lokasi: `backend/tests/`, mencerminkan `app/` dan `scripts/`.
- Database tes: `DATABASE_URL_TEST` (proyek Supabase kedua atau Postgres lokal dari `docker-compose.yml`). Jangan pernah menjalankan tes ke database demo.
- `conftest.py` menyiapkan skema + seed benih 42 sebelum tes.
- Tes rebutan stok dan "setujui dua kali" memakai `concurrent.futures.ThreadPoolExecutor`.
- Jalankan: `pytest`.

## Selesai berarti

- `pytest` lulus.
- Endpoint bisa dipanggil lewat link Vercel (lewat rewrites), bukan hanya `localhost:8000`.
