# Spec Backend

Pemilik: Syahla (API, database, persetujuan, email), Isam (skema, seed, dan tugas S6). Folder: `backend/` selain `app/agen/` dan `app/db/agen.py`. Tugas terkait: S1–S6, I2.

**Istilah:** di layar dan proposal, AI disebut **Asisten** dan pedagang besar disebut **Agen**. Di kode, AI memakai nama `agen` dan pedagang besar memakai nama `penyalur`. Lihat `docs/kontrak.md` bagian 0.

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
  routers/         HTTP saja: auth, produk, katalog, transaksi, agen, aksi, penyalur,
                   unggahan, pengelola, pengguna, dasbor, laporan, demo, sehat
  db/              query database: warung, pengguna, katalog, produk, transaksi, banding,
                   pesanan, laporan, agen, penyalur, unggahan, pengelola
  excel.py         baca dan buat .xlsx (lapis 3)
  persetujuan.py   setujui_aksi, tolak_aksi
  auth.py  email.py  format.py
```

Arah panggilan satu jalur: **routers → persetujuan / db → database**.

- Router tidak boleh berisi SQL.
- Fungsi `db/` tidak boleh tahu soal HTTP (tidak ada `HTTPException` di sana).
- Semua fungsi sinkron (`def`, bukan `async def`).

## Multi-tenant

Satu database untuk semua warung, dipisahkan kolom `warung_id`. Aturan lengkap: `docs/kontrak.md` bagian 5.

```
cookie sesi → butuh_pemilik (atau butuh_warung) → Sesi.warung_id → fungsi db/ (argumen pertama) → WHERE warung_id = :warung_id
```

- Router mengambil `sesi: Sesi = Depends(...)`, lalu meneruskan `sesi.warung_id`. Tidak ada endpoint yang menerima `warung_id` dari klien.
- Kenapa bukan RLS: backend masuk sebagai user `postgres` yang melewati RLS. Karena itu isolasi dijaga kode dan `tests/test_isolasi.py`.
- `daftar_warung`: dalam satu transaksi, simpan `warung` lalu `pengguna` pemilik. Kalau email bentrok (unique violation), semuanya batal dan `EmailTerpakai` dilempar.
- Email dinormalkan (`strip().lower()`) sebelum disimpan dan saat login.

## Agen dan perbandingan harga

- Satu fungsi `bandingkan_penyalur` dipakai Asisten dan halaman `/admin/agen`, supaya hasilnya selalu sama. Syarat kelayakan dan urutannya di `docs/kontrak.md` bagian 5.
- `simpan_draft_pesanan` membaca lagi harga dan ongkir dari database. Argumen dari AI hanya barang, jumlah, dan alasan.
- Router `penyalur.py` dipakai dua peran: `/api/penyalur` dan `/banding` untuk pemilik, `/saya*` untuk Agen. Daftarkan path tetap sebelum path berparameter.

## Unggah Excel (lapis 3)

- `openpyxl` dengan `read_only=True, data_only=True`. Batas 1 MB dicek sebelum berkas dibuka, batas 200 baris dan 20 kolom saat dibaca.
- `PUT .../kolom` memanggil `susun_baris` lagi dari `isi_mentah`. Berkas aslinya tidak disimpan.
- Urutan di router: `baca_sel` → `kenali_template`, kalau `None` → `contoh_untuk_ai` → `kenali_kolom` → `susun_baris` → cocokkan nama yang persis sama (tanpa membedakan huruf besar dan spasi) → sisanya ke `cocokkan_nama` → `simpan_pratinjau`.
- `terapkan_unggahan` mengunci unggahan (`UPDATE ... WHERE status = 'pratinjau'`), mengambil harga dari kolom `baris`, dan mengecek ulang satuan terhadap katalog.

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
| `SudahAda(pesan)` | 409 | `Barang sudah ada di warung` |
| `EmailTerpakai` | 409 | `Email sudah terdaftar` |
| belum login | 401 | `Silakan masuk dulu` |
| peran tidak boleh | 403 | `Khusus pemilik` |
| reset di warung selain demo | 403 | `Khusus warung demo` |
| batas run harian habis | 429 | `Batas perintah asisten hari ini sudah habis` |
| error lain | 500 | `Terjadi kesalahan di server` (detail hanya di log) |

Pesan error dalam Bahasa Indonesia, karena frontend menampilkannya apa adanya.

## Database

- Koneksi lewat `DATABASE_URL` (Session pooler Supabase).
- Skema di `migrations/001_skema.sql`, dijalankan lewat SQL Editor Supabase. Perubahan skema berikutnya jadi file baru (`002_...sql`), jangan mengedit file lama setelah dijalankan.
- RLS dinyalakan di semua tabel tanpa policy.
- Tipe kolom: uuid (`gen_random_uuid()`), uang `integer`, waktu `timestamptz`, JSON `jsonb`.
- Tabel: 17, daftar lengkapnya di `docs/kontrak.md` bagian 5.
- Query selalu pakai parameter (`text("... where id = :id")`, `{"id": ...}`). Jangan menyusun SQL dengan f-string.

### Transaksi kasir (stok aman)

Di `db/transaksi.py → buat_transaksi`, semuanya dalam **satu** transaksi database:

1. Gabungkan item dengan produk yang sama.
2. Untuk tiap item: `UPDATE produk SET stok = stok - :jumlah WHERE id = :id AND warung_id = :warung_id AND aktif AND stok >= :jumlah`. Kalau baris yang berubah 0, rollback, lalu lempar `StokTidakCukup(nama)`, atau `ValidasiGagal` kalau barangnya tidak ada di warung ini.
3. Hitung total dari harga jual saat itu. Kalau tunai dan uang kurang, lempar `UangKurang`.
4. Ambil nomor struk dari `penomoran_struk` (`INSERT ... ON CONFLICT ... RETURNING`, kunci `warung_id` + `tanggal`), lalu tambahkan enam karakter acak dari `secrets`.
5. Simpan `transaksi` dan `item_transaksi` beserta `harga_jual_saat_itu` dan `harga_beli_saat_itu`.

### Persetujuan (sekali jalan)

Di `persetujuan.py → setujui_aksi`:

1. `ambil_aksi(warung_id, aksi_id)`: aksi milik warung lain → `TidakDitemukan`. Lalu validasi argumen ubahan (jumlah > 0, barang ada di pesanan ini, Agen masih layak), lalu hitung ulang total. Kalau gagal, lempar `ValidasiGagal`, dan status tetap `menunggu`.
2. Kunci: `UPDATE aksi_tertunda SET status = 'disetujui', diputuskan_pada = now() WHERE id = :id AND warung_id = :warung_id AND status = 'menunggu'`. Kalau baris yang berubah 0, lempar `SudahDiputuskan`.
3. Jalankan aksinya: `kirim_email_pesanan` + `tandai_pesanan_dikirim`, atau `ubah_harga_jual`.
4. Panggil `lanjutkan_run` milik Naira.

`tolak_aksi` mengunci dengan cara yang sama (status `ditolak`, simpan alasan), lalu memanggil `lanjutkan_run(warung_id, run_id, { tool, disetujui: False, alasan })`.

## Login

- `POST /api/auth/login`: cocokkan bcrypt di tabel `pengguna`, pasang cookie `sesi` (JWT berisi isi `Sesi`: `email`, `peran`, `warung_id`, `nama_warung`, `demo`, `SESSION_SECRET`, 7 hari, httpOnly, SameSite=Lax, Secure di production).
- Lima dependency (`butuh_login`, `butuh_warung`, `butuh_pemilik`, `butuh_penyalur`, `butuh_pengelola`) dipasang sesuai kolom Akses di `docs/kontrak.md` bagian 7. Tanpa sesi: 401. Peran salah: 403.
- Router `GET /api/produk` mengosongkan `harga_beli_terakhir` kalau perannya kasir.
- Yang terbuka tanpa login hanya login, daftar, daftar Agen, struk, wilayah, dan `/api/sehat`.

## Endpoint

Daftar lengkap dan bentuk body/respons: `docs/kontrak.md` bagian 7. Router `agen.py` milik Naira, router lain milik Syahla.

## Fungsi yang dipakai Naira

Tanda tangan di `docs/kontrak.md` bagian 9. Sampai fungsi aslinya siap (28 Desember), Naira memakai versi palsu dengan tanda tangan yang sama. Jangan mengubah tanda tangan tanpa lewat proses *Mengubah kontrak*.

## Email

- `kirim_email_pesanan(warung_id, pesanan_id)` mengirim tabel pesanan (barang, jumlah, harga, ongkir, total via `format_rupiah`) ke `EMAIL_PENYALUR_TIRUAN`. Alamat ini dipakai untuk semua pesanan, apa pun email yang diketik Agen.
- Di tes, email selalu dipalsukan (monkeypatch). Tes tidak boleh mengirim email sungguhan.

## Data seed (Isam)

- `scripts/data_seed.py → buat_data_seed(benih)`: deterministik dengan `random.Random(benih)`, isi sesuai `docs/kontrak.md` bagian 13.
- `scripts/seed.py`: isi ulang data demo saja dengan `buat_data_seed(42)`, buat akun pemilik, kasir, penyalur, dan pengelola.
- `POST /api/demo/reset` memanggil logika yang sama, tanpa menghapus baris `warung`, `penyalur`, dan `pengguna`.

## Tes

- Lokasi: `backend/tests/`, mencerminkan `app/` dan `scripts/`.
- Database tes: `DATABASE_URL_TEST` (proyek Supabase kedua atau Postgres lokal dari `docker-compose.yml`). Jangan pernah menjalankan tes ke database demo.
- `conftest.py` menyiapkan skema + seed benih 42 sebelum tes, ditambah warung kedua untuk tes isolasi.
- `test_isolasi.py`: login sebagai warung B, lalu minta atau ubah data warung A lewat setiap endpoint yang memakai ID. Semuanya harus 404 dan data warung A tidak berubah.
- Tes rebutan stok dan "setujui dua kali" memakai `concurrent.futures.ThreadPoolExecutor`.
- Jalankan: `pytest`.

## Selesai berarti

- `pytest` lulus.
- Endpoint bisa dipanggil lewat link Vercel (lewat rewrites), bukan hanya `localhost:8000`.
