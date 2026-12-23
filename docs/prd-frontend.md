# PRD Frontend: Asisten Restok Warung

| | |
|---|---|
| Pemilik | Haykal |
| Reviewer | Isam |
| Status | Disetujui untuk dikerjakan |
| Tanggal | 22 Des 2026 |
| Tugas terkait | H1–H5 (rencana implementasi) |
| Dokumen terkait | `docs/kontrak.md`, `docs/spec-frontend.md` |

PRD ini menjelaskan **apa** yang harus dibuat dan **kapan dianggap selesai**. Cara teknisnya ada di `docs/spec-frontend.md`.

## 1. Latar belakang

Pemilik warung kecil mencatat penjualan di buku atau tidak mencatat sama sekali, lalu memutuskan belanja stok dari ingatan. Akibatnya barang laku sering habis dan barang tidak laku menumpuk.

Frontend adalah satu-satunya bagian yang dilihat pengguna dan juri. Kasir harus bisa mencatat penjualan dalam beberapa ketukan, dan pemilik harus bisa melihat agen bekerja langkah demi langkah sebelum menyetujui belanja.

## 2. Tujuan

1. Kasir mencatat satu penjualan dalam waktu kurang dari 15 detik untuk 3 barang.
2. Pembeli menerima struk digital lewat link WhatsApp.
3. Pemilik bisa memberi perintah ke agen dan melihat setiap langkahnya di layar, bukan sekadar balasan teks.
4. Tidak ada aksi berisiko tanpa pemilik menekan Setujui di layar.
5. Aplikasi bisa dipasang di layar utama HP dan terasa seperti aplikasi kasir.

## 3. Bukan tujuan

- Pembayaran digital sungguhan (QRIS, payment gateway).
- Halaman pemesanan online untuk pembeli.
- Cetak ke printer thermal.
- Aplikasi native Android/iOS.
- Mode offline penuh (PWA hanya untuk dipasang di layar utama).
- Multi-warung, fitur kelola akun, atau multi-bahasa.

## 4. Pengguna

| Pengguna | Perangkat | Kebutuhan |
|---|---|---|
| Kasir / penjaga warung | HP tegak, kadang tablet | Cepat, tombol besar, sedikit ketikan. Hanya bisa membuka layar Kasir |
| Pemilik warung | HP atau laptop | Melihat ringkasan, memberi perintah ke agen, menyetujui atau menolak |
| Pembeli | HP, lewat link WhatsApp | Melihat struk tanpa login |
| Juri | Laptop dan HP | Membuka link, masuk dengan akun demo kasir atau pemilik |

## 5. Kebutuhan fungsional

Prioritas: **P0** wajib untuk demo, **P1** sebaiknya ada, **P2** kalau sempat.

### 5.1 Kerangka dan PWA (H1)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FE-01 | Manifest PWA: nama, short_name, `start_url /kasir`, `display standalone`, warna tema, ikon 192 dan 512 | P0 |
| FE-02 | Navigasi admin: Dasbor, Produk, Asisten, Laporan, Riwayat | P0 |
| FE-03 | Halaman `/` mengarahkan ke `/kasir` | P1 |

**Kriteria terima:** di Chrome Android, menu "Tambahkan ke layar utama" muncul, dan aplikasi terbuka layar penuh dari ikon.

### 5.2 Kasir (H2)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FE-10 | Grid barang: nama, harga, sisa stok. Barang stok 0 terlihat tapi tidak bisa ditambah | P0 |
| FE-11 | Pencarian barang berdasarkan nama | P0 |
| FE-12 | Keranjang: tambah, kurang, hapus, kosongkan. Total otomatis | P0 |
| FE-13 | Jumlah tidak bisa melebihi stok, muncul peringatan `Stok <nama> tinggal <n>` | P0 |
| FE-14 | Bayar: pilih Tunai / Non-tunai. Tunai: input uang diterima, kembalian dihitung | P0 |
| FE-15 | Error stok (409) dari server ditampilkan, keranjang tidak dikosongkan | P0 |
| FE-16 | Tata letak HP: keranjang di bawah layar. Tablet: keranjang di samping | P1 |
| FE-17 | Tombol nominal cepat untuk uang tunai (uang pas, Rp50.000, Rp100.000) | P2 |

**Kriteria terima:**
- Jual 3 barang dari HP tanpa keyboard fisik dalam kurang dari 15 detik.
- Stok di dasbor berkurang sesuai jumlah terjual.
- Dua HP membeli stok terakhir hampir bersamaan: satu berhasil, satu melihat "Stok tidak cukup".

### 5.3 Struk digital (H2)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FE-20 | `/struk/[nomor]` publik: nama warung, nomor, waktu WIB, barang, total, tunai, kembalian | P0 |
| FE-21 | Tombol "Kirim via WhatsApp" membuka WhatsApp dengan link struk | P0 |
| FE-22 | Nomor tidak ada: tampil "Struk tidak ditemukan" | P0 |
| FE-23 | Tombol "Transaksi baru" kembali ke `/kasir` | P1 |

### 5.4 Login (bersama S5a)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FE-30 | Form email + password, pesan error dari server | P0 |
| FE-31 | `/admin/*` dan `/kasir` tanpa sesi diarahkan ke `/login` | P0 |
| FE-32 | Tombol Keluar di navigasi admin dan layar kasir | P0 |
| FE-33 | Setelah login, kasir ke `/kasir` dan pemilik ke `/admin` | P0 |
| FE-34 | Kasir yang membuka `/admin/*` diarahkan ke `/kasir`. Menu admin tidak tampil untuk kasir | P0 |

### 5.5 Dasbor dan produk (H3)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FE-40 | Kartu omzet hari ini dan jumlah transaksi hari ini | P0 |
| FE-41 | Daftar stok menipis (stok < stok minimum) | P0 |
| FE-42 | Kartu "Menunggu persetujuan" yang menautkan ke Asisten | P0 |
| FE-43 | Tabel produk: nama, stok, harga jual, stok minimum | P0 |
| FE-44 | Tombol "Barang diterima": input jumlah, stok bertambah, jumlah ≤ 0 ditolak | P0 |
| FE-45 | Tombol "Reset data demo" dengan konfirmasi | P1 |

### 5.6 Halaman Asisten (H4), bagian terpenting demo

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FE-50 | Kotak perintah + tombol Jalankan + tombol cepat "Cek stok sekarang" | P0 |
| FE-51 | Checklist rencana dari langkah `rencana`, diberi tanda saat langkah terkait selesai | P0 |
| FE-52 | Riwayat langkah: nama tool, ringkasan input dan output, bisa dibuka untuk detail | P0 |
| FE-53 | Jawaban teks agen ditampilkan di bawah riwayat | P0 |
| FE-54 | Kartu persetujuan: aksi, supplier, barang (jumlah, harga, alasan), total, budget | P0 |
| FE-55 | Tombol Tolak (wajib alasan), Ubah jumlah (input per barang), Setujui | P0 |
| FE-56 | Setujui hanya bisa ditekan sekali (berubah jadi "Memproses..." dan disabled) | P0 |
| FE-57 | Error validasi (400) dan sudah diputuskan (409) tampil di kartu | P0 |
| FE-58 | Status gagal: pesan error + tombol "Coba lagi" | P0 |
| FE-59 | Kartu untuk `ubah_harga_jual`: harga lama, harga baru, alasan | P0 |
| FE-60 | Indikator "Agen sedang bekerja..." selama status berjalan | P1 |
| FE-61 | Lanjut bertanya di run yang sama (lanjutan) | P2 |

**Kriteria terima:**
- Perintah "Siapkan belanja stok minggu ini, budget 2 juta" menampilkan checklist, langkah demi langkah, lalu kartu persetujuan, tanpa me-refresh halaman.
- Ubah jumlah lalu Setujui: email masuk ke inbox supplier tiruan.
- Setujui ditekan dua kali cepat: hanya satu email.
- Tolak dengan alasan: agen menyusun draft baru.

### 5.7 Laporan dan riwayat (H5)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FE-70 | Daftar laporan (periode, waktu dibuat) | P0 |
| FE-71 | Isi laporan dirender dari markdown | P0 |
| FE-72 | Tombol Unduh (`window.print()` ke PDF) | P1 |
| FE-73 | Riwayat run: perintah, waktu, status, keputusan setuju / tolak | P1 |

## 6. Kebutuhan non-fungsional

| Aspek | Kebutuhan |
|---|---|
| Bahasa | Semua teks Bahasa Indonesia |
| Format | Uang `Rp1.850.000`, waktu WIB `1 Jan 2027, 00.30` |
| Responsif | Lebar 360 px (HP) sampai 1440 px (laptop) |
| Sentuh | Tombol utama minimal 44 × 44 px |
| Kecepatan | Halaman kasir siap dipakai < 3 detik di 4G |
| Aksesibilitas | Tombol punya label teks, kontras teks cukup, bisa dipakai dengan keyboard |
| Keamanan | Tidak ada kunci API di kode frontend. Semua akses data lewat `/api/*` |

## 7. Ketergantungan

| Dari | Apa | Kapan dibutuhkan |
|---|---|---|
| Syahla | `GET /api/produk`, `POST /api/transaksi`, `GET /api/struk/{nomor}` | 26 Des |
| Syahla | Login dan peran (S5a) | 28 Des |
| Syahla | `POST /api/produk/{id}/terima`, setujui / tolak | 1–2 Jan |
| Naira | `POST /api/agen/run`, `GET /api/agen/run/{id}` | 30 Des |
| Isam | Nama produk final dan logo | sebelum poster |

Sebelum endpoint siap, pakai data palsu dengan bentuk persis seperti `docs/kontrak.md`.

## 8. Metrik keberhasilan

- Semua kebutuhan P0 selesai dan lolos Tugas X1 di link Vercel, dari HP dan laptop.
- `npx vitest run` lulus.
- Skenario video 3 menit bisa direkam satu kali tanpa ada layar yang macet.

## 9. Jadwal

| Tanggal | Target |
|---|---|
| 22–24 Des | H1: kerangka + PWA |
| 24–27 Des | H2: kasir + struk |
| 27–29 Des | H3: dasbor + produk |
| 29 Des – 1 Jan | H4: halaman Asisten |
| 1–3 Jan | H5: laporan + riwayat |
| 3 Jan | Fitur dibekukan |
| 4–6 Jan | Screenshot proposal, poster |

## 10. Risiko

| Risiko | Penanganan |
|---|---|
| API belum siap | Data palsu dengan bentuk kontrak, ganti di akhir |
| Halaman Asisten terlalu rumit | Kerjakan P0 dulu, tunda P1/P2 |
| Tampilan berantakan di HP | Uji di HP sungguhan sejak H2, bukan hanya di laptop |
| Polling membebani | Hentikan polling saat status bukan `berjalan` atau halaman ditutup |
