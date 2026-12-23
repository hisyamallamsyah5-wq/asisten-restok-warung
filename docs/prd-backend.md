# PRD Backend: Asisten Restok Warung

| | |
|---|---|
| Pemilik | Syahla (API, database, persetujuan, email), Isam (skema, data seed) |
| Reviewer | Naira |
| Status | Disetujui untuk dikerjakan |
| Tanggal | 22 Des 2026 |
| Tugas terkait | S1–S5, I2 (rencana implementasi) |
| Dokumen terkait | `docs/kontrak.md`, `docs/spec-backend.md` |

PRD ini menjelaskan **apa** yang harus dibuat dan **kapan dianggap selesai**. Cara teknisnya ada di `docs/spec-backend.md`.

## 1. Latar belakang

Backend adalah fondasi yang dipakai semua orang: data barang dan penjualan, transaksi kasir, fungsi data untuk tool agen, dan satu-satunya jalan untuk mengirim email ke supplier atau mengubah harga (gerbang persetujuan). Kalau backend salah hitung stok atau mengirim email dua kali, demo gagal di depan juri.

## 2. Tujuan

1. Transaksi kasir tersimpan dan stok berkurang dengan aman, walaupun dua kasir membeli stok terakhir bersamaan.
2. Agen punya fungsi data yang akurat (stok, penjualan, harga supplier, draft pesanan, laporan).
3. Aksi berisiko hanya bisa dijalankan sekali, dan hanya setelah pemilik menyetujui.
4. Data demo bisa dibuat ulang persis sama kapan saja.
5. Aplikasi online dan stabil sampai 19 Januari 2027.

## 3. Bukan tujuan

- Integrasi pembayaran sungguhan.
- Multi-warung, multi-cabang, atau fitur kelola akun (cukup dua akun demo: kasir dan pemilik).
- API supplier sungguhan (supplier dan harganya data sintetis).
- Prediksi dengan machine learning.
- Supabase Auth atau supabase-py.

## 4. Pengguna API

| Pengguna | Memakai |
|---|---|
| Frontend (Haykal) | Semua endpoint di `docs/kontrak.md` bagian 7 |
| Agen (Naira) | Fungsi data di `docs/kontrak.md` bagian 9 |
| Juri | Tidak langsung, lewat frontend dan akun demo |

## 5. Kebutuhan fungsional

Prioritas: **P0** wajib untuk demo, **P1** sebaiknya ada, **P2** kalau sempat.

### 5.1 Fondasi (S1)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| BE-01 | Aplikasi FastAPI dengan `GET /api/sehat` → `{ ok: true }` | P0 |
| BE-02 | Semua error dikirim sebagai `{ "error": "pesan" }`, termasuk validasi (400) dan error tak terduga (500) | P0 |
| BE-03 | Skema `001_skema.sql`: 12 tabel di kontrak, RLS menyala di semua tabel | P0 |
| BE-04 | Koneksi ke Supabase lewat Session pooler, konfigurasi dari env | P0 |
| BE-05 | `format_rupiah` dan `format_tanggal_wib` versi Python | P0 |
| BE-06 | Deploy pertama: halaman Vercel menampilkan hasil `/api/sehat` dari backend production | P0 |

### 5.2 Data sintetis (I2)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| BE-10 | `buat_data_seed(benih)` deterministik: benih sama, data sama persis | P0 |
| BE-11 | 25 produk dengan nama barang warung, 3 supplier fiktif, harga supplier untuk tiap produk | P0 |
| BE-12 | Transaksi 28 hari terakhir dengan pola realistis (telur, gula, minyak laku; beberapa barang jarang laku) | P0 |
| BE-13 | Stok Telur Ayam di bawah stok minimum, supaya agen pasti menyarankan restok | P0 |
| BE-14 | `scripts/seed.py` mengosongkan tabel, mengisi data benih 42, membuat akun demo kasir dan pemilik | P0 |

### 5.3 Kasir (S2)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| BE-20 | `GET /api/produk` mengembalikan semua produk. Untuk kasir, `harga_beli_terakhir` bernilai `null` | P0 |
| BE-21 | `POST /api/transaksi`: stok berkurang, transaksi + item tersimpan dengan harga jual dan harga beli saat itu | P0 |
| BE-22 | Stok tidak cukup → 409 `Stok tidak cukup: <nama>`, tidak ada data yang tersimpan | P0 |
| BE-23 | Tunai dengan uang kurang → 400 `Uang kurang` | P0 |
| BE-24 | Nomor struk `TRX-YYYYMMDD-0001`, urut per hari (WIB), tidak pernah bentrok | P0 |
| BE-25 | `GET /api/struk/{nomor}` mengembalikan struk lengkap atau 404 | P0 |
| BE-26 | Jumlah item ≤ 0 atau produk tidak ada → 400 | P0 |

**Kriteria terima:** tes "dua transaksi berebut stok terakhir" lulus: tepat satu berhasil, stok akhir 0.

### 5.4 Fungsi data untuk agen dan supplier tiruan (S3)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| BE-30 | `ambil_stok`, `ubah_harga_jual`, `terima_barang` sesuai kontrak | P0 |
| BE-31 | `ringkas_penjualan(mulai, selesai)`: terjual, omzet, laba kotor per barang | P0 |
| BE-32 | `harga_supplier(produk_id)`: 3 supplier, urut termurah | P0 |
| BE-33 | `simpan_draft_pesanan`: total dihitung server, status `draft` | P0 |
| BE-34 | `simpan_laporan` | P0 |
| BE-35 | `GET /api/supplier-tiruan/harga?produk_id=` | P0 |
| BE-36 | `POST /api/produk/{id}/terima`: stok bertambah, jumlah ≤ 0 → 400 | P0 |
| BE-37 | `GET /api/dasbor`, `GET /api/laporan`, `GET /api/laporan/{id}` sesuai `docs/kontrak.md` bagian 7 | P0 |

### 5.5 Gerbang persetujuan dan email (S4)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| BE-40 | `setujui_aksi`: validasi argumen dulu, lalu kunci, lalu jalankan aksi, lalu lanjutkan run agen | P0 |
| BE-41 | Setujui dua kali bersamaan: satu berhasil, satu 409, email hanya terkirim sekali | P0 |
| BE-42 | Jumlah 0 / negatif di argumen ubahan → 400, aksi tetap `menunggu` | P0 |
| BE-43 | `tolak_aksi`: simpan alasan, kirim alasan ke agen lewat `lanjutkan_run` | P0 |
| BE-44 | `kirim_email_pesanan` lewat Resend: tabel barang, jumlah, harga, total, ke inbox supplier tiruan | P0 |
| BE-45 | Setelah email terkirim, pesanan berstatus `dikirim` dan tercatat sebagai pengeluaran | P0 |
| BE-46 | `ubah_harga_jual` setelah disetujui langsung terlihat di kasir | P0 |
| BE-47 | Email gagal terkirim: aksi tidak ditandai dikirim, error dicatat dan diteruskan ke agen | P1 |

### 5.6 Login dan reset demo (S5a, S5b)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| BE-50 | `POST /api/auth/login` dengan bcrypt, cookie `sesi` JWT httpOnly | P0 |
| BE-51 | Semua endpoint selain `publik` mengembalikan 401 tanpa sesi yang sah | P0 |
| BE-52 | `POST /api/auth/logout`, `GET /api/auth/saya` (berisi `peran`) | P0 |
| BE-53 | `POST /api/demo/reset` mengembalikan data ke kondisi benih 42 | P0 |
| BE-54 | Kasir memanggil endpoint khusus `pemilik` → 403 `Khusus pemilik` | P0 |

## 6. Kebutuhan non-fungsional

| Aspek | Kebutuhan |
|---|---|
| Kebenaran data | Uang integer, tidak ada pembulatan desimal. Stok tidak pernah negatif |
| Keamanan | Query berparameter. Kunci hanya di env. RLS menyala. Password di-hash bcrypt |
| Kecepatan | Endpoint kasir < 500 ms di production |
| Ketersediaan | Online sampai 19 Jan 2027, tidak tidur saat demo live |
| Bahasa | Pesan error Bahasa Indonesia |
| Tes | `pytest` lulus, tes tidak pernah menyentuh database demo atau mengirim email sungguhan |

## 7. Ketergantungan

| Dari / ke | Apa | Kapan |
|---|---|---|
| Isam → Syahla | Skema + data seed | 23 Des |
| Syahla → Naira | Fungsi data asli (sebelumnya Naira pakai versi palsu) | 27 Des |
| Naira → Syahla | `lanjutkan_run`, `ambil_aksi` untuk S4 | 30 Des |
| Syahla → Haykal | Endpoint kasir | 26 Des |
| Isam | Akun Supabase, Resend, inbox supplier tiruan, hosting backend | 23 Des |

## 8. Metrik keberhasilan

- Semua kebutuhan P0 selesai, `pytest` lulus.
- Lima kasus *Fokus review* di `docs/kontrak.md` punya tes yang lulus.
- Tugas X1 lolos di link Vercel.
- Tidak ada kunci rahasia di riwayat git.

## 9. Jadwal

| Tanggal | Target |
|---|---|
| 22–23 Des | S1 fondasi + deploy, I2 data seed |
| 24–26 Des | S2 transaksi kasir |
| 26–28 Des | S3 fungsi data + supplier tiruan |
| 28 Des | S5a login + peran (setelah S3) |
| 29 Des – 1 Jan | S4 persetujuan + email |
| 2 Jan | S5b reset demo |
| 3 Jan | Fitur dibekukan |
| 4–6 Jan | Perbaikan bug, versi library untuk proposal |

## 10. Risiko

| Risiko | Penanganan |
|---|---|
| Hosting backend tidur atau mati saat demo | Pilih hosting yang tidak tidur, cek status sebelum presentasi |
| Proyek Supabase gratis dijeda | Aktivitas rutin, cek dasbor sebelum presentasi |
| Tes merusak data demo | `DATABASE_URL_TEST` terpisah, conftest menolak jalan kalau URL sama dengan `DATABASE_URL` |
| Kunci bocor ke repo publik | `.gitignore`, review PR, kalau bocor langsung ganti kuncinya |
| Email masuk spam | Kirim ke inbox milik tim, cek sebelum rekam video |
