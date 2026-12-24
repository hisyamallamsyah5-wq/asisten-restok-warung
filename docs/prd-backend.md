# PRD Backend: Asisten Restok Warung

| | |
|---|---|
| Pemilik | Syahla (API, database, persetujuan, email), Isam (skema, data seed, barang, Agen, pengelola, unggah Excel) |
| Reviewer | Naira |
| Status | Disetujui untuk dikerjakan |
| Tanggal | 22 Des 2026, revisi *multi-tenant*, Agen, dan pengelola 23 Des 2026 |
| Tugas terkait | S1–S6, I2 (rencana implementasi) |
| Dokumen terkait | `docs/kontrak.md`, `docs/spec-backend.md` |

**Istilah:** di layar dan proposal, AI disebut **Asisten** dan pedagang besar disebut **Agen**. Di kode, AI memakai nama `agen` dan pedagang besar memakai nama `penyalur`. Lihat `docs/kontrak.md` bagian 0.

PRD ini menjelaskan **apa** yang harus dibuat dan **kapan dianggap selesai**. Cara teknisnya ada di `docs/spec-backend.md`.

## 1. Latar belakang

Backend adalah fondasi yang dipakai semua orang: data barang dan penjualan, transaksi kasir, fungsi data untuk tool Asisten, dan satu-satunya jalan untuk mengirim email pesanan ke Agen atau mengubah harga (gerbang persetujuan). Kalau backend salah hitung stok atau mengirim email dua kali, demo gagal di depan juri.

## 2. Tujuan

1. Transaksi kasir tersimpan dan stok berkurang dengan aman, walaupun dua kasir membeli stok terakhir bersamaan.
2. Asisten punya fungsi data yang akurat (stok, penjualan, perbandingan Agen, draft pesanan, laporan).
3. Aksi berisiko hanya bisa dijalankan sekali, dan hanya setelah pemilik menyetujui.
4. Data demo bisa dibuat ulang persis sama kapan saja.
5. Aplikasi online dan stabil sampai 19 Januari 2027.
6. Banyak warung dan Agen memakai satu aplikasi, dan tidak ada yang bisa membaca atau mengubah data pihak lain.
7. Hanya Agen terverifikasi yang harganya dipakai Asisten.

## 3. Bukan tujuan

- Integrasi pembayaran sungguhan.
- Multi-cabang, satu akun untuk beberapa warung, lupa password, verifikasi email, hapus akun, dan paket berbayar.
- Koreksi stok manual (stok opname). Stok hanya berubah lewat penjualan dan terima barang.
- Agen memproses pesanan atau mengelola stok di aplikasi. Pesanan sampai lewat email.
- Upload dan pemeriksaan dokumen izin usaha. Cukup nomor NIB fiktif.
- Prediksi dengan machine learning.
- Supabase Auth atau supabase-py.

## 4. Pengguna API

| Pengguna | Memakai |
|---|---|
| Frontend (Haykal) | Semua endpoint di `docs/kontrak.md` bagian 7 |
| Agen (Naira) | Fungsi data di `docs/kontrak.md` bagian 9 |
| Agen dan pengelola | Endpoint `/api/penyalur/saya*` dan `/api/pengelola*` lewat halamannya |
| Juri | Tidak langsung, lewat frontend dan akun demo |

## 5. Kebutuhan fungsional

Prioritas: **P0** wajib untuk demo, **P1** sebaiknya ada, **P2** kalau sempat.

### 5.1 Fondasi (S1)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| BE-01 | Aplikasi FastAPI dengan `GET /api/sehat` → `{ ok: true }` | P0 |
| BE-02 | Semua error dikirim sebagai `{ "error": "pesan" }`, termasuk validasi (400) dan error tak terduga (500) | P0 |
| BE-03 | Skema `001_skema.sql`: 17 tabel di kontrak bagian 5, `CHECK` peran, RLS menyala di semua tabel | P0 |
| BE-04 | Koneksi ke Supabase lewat Session pooler, konfigurasi dari env | P0 |
| BE-05 | `format_rupiah` dan `format_tanggal_wib` versi Python | P0 |
| BE-06 | Deploy pertama: halaman Vercel menampilkan hasil `/api/sehat` dari backend production | P0 |

### 5.2 Data sintetis (I2)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| BE-10 | `buat_data_seed(benih)` deterministik: benih sama, data sama persis | P0 |
| BE-11 | Warung demo dengan 25 barang dari katalog (± 40 barang) dan 6 wilayah fiktif | P0 |
| BE-12 | Transaksi 28 hari terakhir dengan pola realistis (telur, gula, minyak laku; beberapa barang jarang laku) | P0 |
| BE-13 | Stok Telur Ayam di bawah stok minimum, supaya agen pasti menyarankan restok | P0 |
| BE-14 | `scripts/seed.py` mengisi ulang data demo dengan benih 42 dan membuat akun pemilik, kasir, penyalur, dan pengelola, tanpa menyentuh data lain | P0 |
| BE-15 | 5 Agen demo sesuai kontrak bagian 13. Harga telur per kg termurah bukan total termurah | P0 |

### 5.3 Kasir (S2)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| BE-20 | `GET /api/produk` mengembalikan semua produk aktif milik warung di sesi. Untuk kasir, `harga_beli_terakhir` bernilai `null` | P0 |
| BE-21 | `POST /api/transaksi`: stok berkurang, transaksi + item tersimpan dengan harga jual dan harga beli saat itu | P0 |
| BE-22 | Stok tidak cukup → 409 `Stok tidak cukup: <nama>`, tidak ada data yang tersimpan | P0 |
| BE-23 | Tunai dengan uang kurang → 400 `Uang kurang` | P0 |
| BE-24 | Nomor struk `TRX-YYYYMMDD-0001-K7Q2MX`: urut per warung per hari (WIB), akhiran acak, tidak pernah bentrok antarwarung | P0 |
| BE-25 | `GET /api/struk/{nomor}` mengembalikan struk lengkap (termasuk nama warung) atau 404 | P0 |
| BE-26 | Jumlah item ≤ 0 atau produk tidak ada → 400 | P0 |

**Kriteria terima:** tes "dua transaksi berebut stok terakhir" lulus: tepat satu berhasil, stok akhir 0.

### 5.4 Data untuk Asisten dan perbandingan Agen (S3)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| BE-30 | `ambil_stok`, `ubah_harga_jual`, `terima_barang` sesuai kontrak | P0 |
| BE-31 | `ringkas_penjualan(warung_id, mulai, selesai)`: terjual, omzet, laba kotor per barang | P0 |
| BE-32 | `bandingkan_penyalur`: hanya Agen terverifikasi, aktif, dan melayani wilayah warung. Urut kelengkapan lalu total termurah (termasuk ongkir) | P0 |
| BE-33 | `simpan_draft_pesanan`: harga, ongkir, dan total diisi server, menolak kalau melebihi budget, status `draft` | P0 |
| BE-34 | `simpan_laporan` | P0 |
| BE-35 | `GET /api/penyalur` dan `POST /api/penyalur/banding` | P0 |
| BE-36 | `POST /api/produk/{id}/terima`: stok bertambah, jumlah ≤ 0 → 400 | P0 |
| BE-37 | `GET /api/dasbor`, `GET /api/laporan`, `GET /api/laporan/{id}` sesuai `docs/kontrak.md` bagian 7 | P0 |

### 5.5 Gerbang persetujuan dan email (S4)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| BE-40 | `setujui_aksi`: validasi argumen dulu, lalu kunci, lalu jalankan aksi, lalu lanjutkan run agen | P0 |
| BE-41 | Setujui dua kali bersamaan: satu berhasil, satu 409, email hanya terkirim sekali | P0 |
| BE-42 | Jumlah 0 / negatif di argumen ubahan → 400, aksi tetap `menunggu` | P0 |
| BE-43 | `tolak_aksi`: simpan alasan, kirim alasan ke agen lewat `lanjutkan_run` | P0 |
| BE-44 | `kirim_email_pesanan` lewat Resend: barang, jumlah, harga, ongkir, total, alamat kirim, ke `EMAIL_PENYALUR_TIRUAN` | P0 |
| BE-45 | Setelah email terkirim, pesanan berstatus `dikirim` dan tercatat sebagai pengeluaran | P0 |
| BE-46 | `ubah_harga_jual` setelah disetujui langsung terlihat di kasir | P0 |
| BE-47 | Email gagal terkirim: aksi tidak ditandai dikirim, error dicatat dan diteruskan ke agen | P1 |

### 5.6 Login dan reset demo (S5a, S5b)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| BE-50 | `POST /api/auth/login` dengan bcrypt, cookie `sesi` JWT httpOnly | P0 |
| BE-51 | Semua endpoint selain `publik` mengembalikan 401 tanpa sesi yang sah | P0 |
| BE-52 | `POST /api/auth/logout`, `GET /api/auth/saya` (berisi `peran`) | P0 |
| BE-53 | `POST /api/demo/reset` mengembalikan data warung demo, Agen demo, dan katalog seed ke benih 42. Data lain utuh, dan pemilik warung lain mendapat 403 | P0 |
| BE-54 | Peran yang salah → 403 dengan pesan sesuai tabel dependency di kontrak bagian 8 | P0 |

### 5.7 Multi-tenant: daftar warung dan isolasi (S5a)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| BE-60 | `POST /api/auth/daftar` membuat warung kosong dan akun pemilik dalam satu transaksi, lalu memasang cookie sesi | P0 |
| BE-61 | Email unik di seluruh aplikasi (409), password minimal 8 karakter (400) | P0 |
| BE-62 | Semua query data warung disaring dengan `warung_id` dari sesi. ID milik warung lain → 404 | P0 |

**Kriteria terima:** `tests/test_isolasi.py` lulus untuk setiap endpoint yang memakai ID.

### 5.8 Barang dan akun kasir (S6a, S6e)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| BE-70 | `POST /api/produk`: tambah barang dari katalog dengan stok awal. Barang yang sama dua kali → 409 | P0 |
| BE-71 | `PUT /api/produk/{id}`: ubah harga dan stok minimum, stok tidak ikut berubah | P0 |
| BE-72 | `DELETE /api/produk/{id}`: nonaktifkan barang, riwayat dan struk lama tetap ada | P1 |
| BE-75 | `GET`, `POST /api/pengguna`: pemilik membuat akun kasir | P2 |

### 5.9 Katalog, Agen, dan pengelola (S6a–S6e)

P0 di tabel ini adalah lapis 1, P1 lapis 2, dan P2 lapis 3.

| ID | Kebutuhan | Prioritas |
|---|---|---|
| BE-80 | `GET /api/katalog`, isi awal dari seed | P0 |
| BE-81 | Pengelola menambah dan mengubah barang katalog. Satuan tidak bisa diubah | P1 |
| BE-90 | `POST /api/auth/daftar-agen`: status awal `menunggu` | P1 |
| BE-91 | Agen mengubah profil. Ganti nama atau NIB → `menunggu` lagi | P1 |
| BE-92 | Agen mengatur wilayah kirim dan ongkir | P1 |
| BE-93 | Agen menambah, mengubah, dan menghapus harga per barang katalog | P1 |
| BE-94 | Pengelola melihat Agen beserta harganya, lalu menyetujui atau menolak dengan alasan | P1 |
| BE-95 | Pengelola mendapat 403 di semua endpoint data usaha warung | P1 |
| BE-96 | Membaca Excel milik Agen sendiri dengan kode biasa. Template hanya pilihan | P2 |
| BE-97 | Pratinjau: nama dicocokkan ke katalog, status per baris, belum mengubah harga | P2 |
| BE-98 | Simpan unggahan: harga diambil dari server, hanya sekali | P2 |
| BE-99 | Menonaktifkan warung atau Agen, berlaku juga untuk sesi yang masih aktif | P2 |
| BE-100 | Kolom dikenali otomatis dan bisa diganti Agen. Angka selalu dibaca kode dari kolom yang dipilih | P2 |

## 6. Kebutuhan non-fungsional

| Aspek | Kebutuhan |
|---|---|
| Kebenaran data | Uang integer, tidak ada pembulatan desimal. Stok tidak pernah negatif |
| Keamanan | Query berparameter. Kunci hanya di env. RLS menyala. Data antarwarung terisolasi. Password di-hash bcrypt |
| Kecepatan | Endpoint kasir < 500 ms di production |
| Ketersediaan | Online sampai 19 Jan 2027, tidak tidur saat demo live |
| Bahasa | Pesan error Bahasa Indonesia |
| Tes | `pytest` lulus, tes tidak pernah menyentuh database demo atau mengirim email sungguhan |

## 7. Ketergantungan

| Dari / ke | Apa | Kapan |
|---|---|---|
| Isam → Syahla | Skema + data seed | 23 Des |
| Syahla → semua | Login dan `warung_id` dari sesi (S5a) | 24 Des |
| Syahla → Naira | Fungsi data asli (sebelumnya Naira pakai versi palsu) | 28 Des |
| Isam → Haykal | Barang (S6a), Agen (S6b), pengelola (S6c), unggahan (S6d) | 26, 28, 30 Des, 1 Jan |
| Naira → Syahla | `lanjutkan_run`, `ambil_aksi` untuk S4 | 30 Des |
| Syahla → Haykal | Endpoint kasir | 26 Des |
| Isam | Akun Supabase, Resend, inbox `EMAIL_PENYALUR_TIRUAN`, hosting backend | 23 Des |

## 8. Metrik keberhasilan

- Semua kebutuhan P0 selesai, `pytest` lulus.
- Sembilan kasus *Fokus review* di `docs/kontrak.md` punya tes yang lulus.
- Tugas X1 lolos di link Vercel.
- Tidak ada kunci rahasia di riwayat git.

## 9. Jadwal

| Tanggal | Target |
|---|---|
| 22–24 Des | S1 fondasi + deploy, I2 skema + data demo |
| 24 Des | S5a login, daftar warung, isolasi |
| 25–26 Des | S2 transaksi kasir |
| 27–28 Des | S3 data + perbandingan Agen |
| 25 Des – 2 Jan | S6 barang, Agen, pengelola, unggah Excel, akun kasir (Isam) |
| 29 Des – 1 Jan | S4 persetujuan + email |
| 2 Jan | S5b reset demo |
| 3 Jan | Fitur dibekukan |
| 4–6 Jan | Perbaikan bug, versi library untuk proposal |

## 10. Risiko

| Risiko | Penanganan |
|---|---|
| Satu query lupa disaring, data warung lain bocor | `warung_id` argumen pertama semua fungsi `db/`, tes isolasi per endpoint, cek di checklist PR |
| Pekerjaan bertambah menjelang 3 Jan | Tiga lapis dan titik cek 28 Des, 31 Des, 2 Jan (kontrak bagian 1). Potong dari lapis 3 |
| Agen palsu memasang harga sangat murah | Hanya Agen terverifikasi yang dibandingkan, dan pengelola bisa melihat harganya sebelum menyetujui |
| Akun pengelola disalahgunakan karena repo publik | Password tidak ditulis di README, hanya di env |
| Pendaftar umum mengirim email atau menghabiskan kuota | Semua email ke inbox tim, batas run harian per warung |
| Hosting backend tidur atau mati saat demo | Pilih hosting yang tidak tidur, cek status sebelum presentasi |
| Proyek Supabase gratis dijeda | Aktivitas rutin, cek dasbor sebelum presentasi |
| Tes merusak data demo | `DATABASE_URL_TEST` terpisah, conftest menolak jalan kalau URL sama dengan `DATABASE_URL` |
| Kunci bocor ke repo publik | `.gitignore`, review PR, kalau bocor langsung ganti kuncinya |
| Email masuk spam | Kirim ke inbox milik tim, cek sebelum rekam video |
