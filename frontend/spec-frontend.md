# Spec Frontend

Pemilik: Haykal. Folder: `frontend/`. Tugas terkait: H1–H5.

## Status implementasi

### H1 — disetujui

- Halaman awal mengarahkan ke `/kasir`. Navigasi bersama untuk admin berisi Dasbor, Produk, Asisten, Laporan, Riwayat, dan Keluar.
- Manifest membuka `/kasir` dalam mode standalone. Ikon PNG 192 × 192 dan 512 × 512 memakai biru tua dengan aksen kuning hangat. Latar terang memakai krem.
- Helper API memakai path relatif, mengirim cookie sesi, dan mengarahkan halaman admin ke `/login` saat menerima 401. Tipe mengikuti kontrak, dengan format Rupiah dan waktu WIB.
- Tes H1, lint, dan build produksi lulus. Manifest, ikon, pengalihan, serta navigasi diperiksa lewat HTTP lokal. Pemasangan dari Chrome Android belum diverifikasi di perangkat.
- Penyesuaian H1 ke kontrak baru disetujui. Tipe bersama mengikuti bagian 6. Navigasi menampilkan nama warung dari `GET /api/auth/saya` dan menu **Agen** untuk penyalur. Respons 401 di kasir atau admin mengarahkan ke login.
- Emblem di navigasi admin memakai CSS 3D dan bisa diputar lewat klik, sentuh, atau keyboard. Pengaturan pengurangan gerak dihormati. Verifikasi H1 baru mencakup 28 tes, lint, build, dan pemeriksaan di browser lokal.

### H2 — disetujui

- `/kasir` menyediakan pencarian, jumlah barang sesuai stok, pembayaran tunai dan non-tunai, serta kembalian. Keranjang tetap terisi saat API menolak transaksi karena stok tidak cukup.
- `/struk/[nomor]` menampilkan rincian, total, waktu WIB, tautan WhatsApp, dan tombol Transaksi baru. Nama yang ditampilkan adalah Warung Restok.
- Tampilan memakai kartu terang, judul Bricolage Grotesque, teks Plus Jakarta Sans, dan palet biru-krem. Keranjang di bawah katalog pada HP dan di samping pada tablet.
- Alur tiga barang sampai struk, perubahan stok, dan pemuatan ulang struk diperiksa di browser lokal dengan data sintetis. Tes H2, lint, dan build produksi lulus. Struk mock tersimpan di browser yang membuat transaksi.
- Penyesuaian H2 ke kontrak baru disetujui. Pemilik dan kasir masuk sebelum bertransaksi. Nama warung dibaca dari sesi, dan tautan dasbor hanya tampil untuk pemilik. Struk publik mengambil `nama_warung` dari API dan memakai nomor dengan akhiran enam karakter.
- Kasir dan struk memakai emblem CSS 3D interaktif. Alur akun kasir, pembayaran, dan akses struk setelah logout teruji di browser lokal. Enam karakter pada nomor mock ikut diteruskan ke tautan WhatsApp.

### H3 — disetujui

- Pemilik masuk dari `/login` dan keluar lewat navigasi admin. Rute admin tanpa cookie sesi mengarahkan ke login.
- Dasbor menampilkan omzet dan transaksi hari ini, stok menipis, serta tautan ke persetujuan. Produk menampilkan harga, stok, dan batas minimum. Penerimaan barang memvalidasi jumlah, dan reset demo meminta konfirmasi.
- Tampilan admin memakai panel navigasi biru tua, kartu terang, dan latar krem. Daftar produk menyesuaikan susunan pada HP.
- Login, dasbor, dan logout diperiksa pada browser lokal. 18 tes, lint, dan build produksi lulus. Alur demo memakai data sintetis dalam browser. Integrasi backend asli menunggu endpoint tim.
- Penyesuaian H3 ke kontrak baru disetujui. Login mengarahkan empat peran ke halaman masing-masing. Pendaftaran warung memakai daftar wilayah dan membuka dasbor. Warung baru punya panduan mulai jualan, dan data mock tiap warung tersimpan terpisah.
- Produk mendukung pencarian katalog, tambah, ubah harga dan stok minimum, barang diterima, serta hapus dengan konfirmasi. Reset hanya tampil untuk sesi demo. Verifikasi H3 mencakup 38 tes, lint, build, dan alur daftar sampai tambah produk di browser lokal.

### H4 — disetujui

- Halaman Asisten menampilkan checklist, riwayat langkah, jawaban, dan persetujuan tanpa memuat ulang. Mock mendukung cek stok, draf belanja, dan usulan perubahan harga jual.
- Kartu pesanan menampilkan Agen tujuan, subtotal, ongkir, total, dan anggaran. Perubahan jumlah mengirim ID produk dan jumlah sesuai kontrak. Persetujuan mock tidak mengirim email.
- Kotak stok CSS 3D yang mengikuti penunjuk dan bisa diputar, serta animasi Framer Motion, disetujui. Alur belanja hingga persetujuan diuji di browser lokal. Sebanyak 39 tes, lint, dan build lulus.

### H5 — disetujui

- Laporan menampilkan daftar periode dan waktu pembuatan dalam WIB. Isi Markdown mendukung tabel dan daftar. Tombol Unduh PDF membuka dialog cetak browser untuk laporan terpilih.
- Riwayat menampilkan hingga 50 perintah Asisten terbaru beserta waktu, status, dan keputusan terakhir. Mock menyimpan riwayat per warung. Contoh laporan tersedia untuk warung demo.
- Verifikasi H5 mencakup 41 tes, lint, build, pergantian periode lewat keyboard, tampilan HP, dan pencatatan perintah di browser.

### H6 — disetujui

- Agen bisa mendaftar, mengubah profil, mengatur wilayah kirim dan ongkir, serta mengelola harga per barang. Perubahan nama usaha atau NIB memicu verifikasi ulang.
- Pengelola bisa meninjau harga, menyetujui atau menolak Agen dengan alasan, serta mengelola katalog. Pemilik bisa membandingkan total termasuk ongkir dan minimal pesanan dari Agen yang melayani wilayah warung.
- H6 memakai mock dan desain gelap-kuning tanpa 3D. Sebanyak 45 tes, lint, dan build lulus. Pergantian akun dan perbandingan harga diperiksa di browser.

## Stack

| Bagian | Pilihan |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Bentuk aplikasi | PWA (manifest + ikon 192 dan 512), `start_url: /kasir`, `display: standalone` |
| Tes | Vitest + React Testing Library + jsdom + msw (API palsu), konfigurasi di `vitest.config.ts` |
| Deploy | Vercel, Root Directory `frontend` |

Versi pasti ada di `frontend/package.json` dan `package-lock.json`. Laporkan ke Isam untuk proposal.

Next.js 16 punya beberapa perubahan dibanding versi lama (misalnya `middleware.ts` sekarang bernama `proxy.ts`). Kalau ragu, baca dokumentasi yang ikut terpasang di `frontend/node_modules/next/dist/docs/` (lihat juga `frontend/AGENTS.md`).

## Struktur

```
frontend/
  src/app/            halaman (lihat tabel di bawah)
  src/components/     komponen; kasir/ dan asisten/ untuk komponen khusus halaman
  src/hooks/          usePollingRun
  src/lib/
    types.ts          salinan tipe bersama
    format.ts         formatRupiah, formatTanggalWIB
    api.ts            helper fetch
    keranjang.ts      keranjangReducer, linkWhatsAppStruk
  src/proxy.ts        proteksi /admin/* (Next.js 16, dulu middleware.ts)
  next.config.ts      rewrites /api/* ke backend
  tests/              lib/ dan components/
```

## Halaman

| Path | Login | Isi |
|---|---|---|
| `/login` | tidak | Form email + password, panggil `POST /api/auth/login`, lalu ke `/admin` |
| `/kasir` | tidak | Grid barang + cari, keranjang, Bayar (Tunai / Non-tunai), kembalian |
| `/struk/[nomor]` | tidak | Struk publik + tombol "Kirim via WhatsApp". Nomor tidak ada: "Struk tidak ditemukan" |
| `/admin` | ya | Omzet hari ini, jumlah transaksi, stok menipis, kartu "Menunggu persetujuan" |
| `/admin/produk` | ya | Tabel barang, tombol "Barang diterima" |
| `/admin/asisten` | ya | Kotak perintah, checklist rencana, riwayat langkah, jawaban, kartu persetujuan |
| `/admin/laporan` | ya | Daftar laporan, isi markdown, unduh lewat `window.print()` |
| `/admin/riwayat` | ya | Daftar run dan keputusan setuju / tolak |

Layar kasir dirancang untuk HP tegak dulu, lalu tablet (keranjang di samping).

## Aturan

### Memanggil API

- Selalu path relatif: `fetch('/api/produk')`. Jangan menulis URL backend di kode. `next.config.ts` meneruskan `/api/*` ke `BACKEND_URL`.
- Semua request lewat helper di `src/lib/api.ts`, yang:
  - mengirim `credentials: 'include'` supaya cookie sesi ikut;
  - kalau respons tidak `ok`, membaca `{ error }` dan melempar `Error(error)`;
  - kalau status 401 di halaman admin, mengarahkan ke `/login`.
- Daftar endpoint, body, dan respons: `docs/kontrak.md` bagian 7. Jangan menebak bentuk respons.

### Tipe data

- `src/lib/types.ts` adalah salinan `backend/app/schemas.py`. Nama field snake_case, sama persis.
- Field kosong datang sebagai `null`, bukan `undefined`.
- Tipe tidak boleh diubah sepihak. Ikuti bagian *Mengubah kontrak* di `CONTRIBUTING.md`.

### Tampilan

- Semua teks di layar dalam Bahasa Indonesia.
- Uang selalu lewat `formatRupiah(n)` → `Rp1.850.000`. Jangan memformat manual.
- Waktu selalu lewat `formatTanggalWIB(iso)` → `1 Jan 2027, 00.30`.
- Error dari API ditampilkan apa adanya (pesannya sudah Bahasa Indonesia dari backend).
- selalu ada frame motion dan 3d supaya web terlihat interaktif dan wwahh sampai juri bilang ini web desaainnya gila banget pake skill $ui-ux-pro-max dan 3d nya pake $3dviz-pro-max

### Kasir

- Jumlah di keranjang tidak boleh melebihi stok. Peringatan: `Stok <nama> tinggal <n>`.
- Error 409 dari `POST /api/transaksi` ditampilkan sebagai pesan, dan keranjang **tidak** dikosongkan.
- Setelah bayar sukses, pindah ke `/struk/<nomor_struk>`.
- Link WhatsApp: `https://wa.me/?text=` + `encodeURIComponent('Struk belanja Anda: <baseUrl>/struk/<nomor>')`.

### Halaman Asisten

- Browser membuat `run_id` dengan `crypto.randomUUID()`, mengirim `POST /api/agen/run`, dan mulai membaca status. `lanjutan: true` memakai ID run yang sama.
- `usePollingRun(runId)` memanggil `GET /api/agen/run/{id}` setiap 1000 ms dan berhenti saat status bukan `berjalan`.
- Checklist rencana diambil dari langkah berjenis `rencana`.
- Riwayat langkah: nama tool, ringkasan input dan output, bisa dibuka untuk detail.
- Kartu persetujuan:
  - Isi pesanan mencakup Agen tujuan, barang (jumlah, satuan, harga, alasan), subtotal, ongkir, total, dan anggaran. Usulan harga menampilkan harga lama, harga baru, dan alasan.
  - Tombol: Tolak (wajib isi alasan), Ubah jumlah (input per barang), Setujui.
  - Perubahan jumlah mengirim `{ jumlah: [{ produk_id, jumlah }] }`. Subtotal dan total final dihitung ulang oleh API dengan harga dan ongkir dari draf.
  - Setelah Setujui ditekan, tombol berubah jadi "Memproses..." dan disabled.
  - Error 400 (validasi) dan 409 (sudah diputuskan) ditampilkan di kartu.
- Status `gagal`: tampilkan pesan error dari langkah terakhir dan tombol "Coba lagi".
- Halaman memakai kotak stok 3D yang mengikuti penunjuk dan bisa diputar lewat klik, sentuh, atau keyboard. Motion menganimasikan pembuka halaman dan kemunculan kartu persetujuan. skillnya

### Login

- `src/proxy.ts` hanya mengecek cookie `sesi` ada. Kalau tidak ada, `/admin/*` diarahkan ke `/login`.
- Pemeriksaan sungguhan dilakukan backend (401).

## Sebelum backend siap

Pakai data palsu dari `src/mock/*.json` dengan bentuk persis seperti `docs/kontrak.md`. `src/lib/api.ts` membaca mock kalau `NEXT_PUBLIC_PAKAI_MOCK=1` di `.env.local`. Saat backend siap, cukup hapus variabel itu. Komponen tidak boleh diubah. Di tes, API dipalsukan dengan msw.

## Tes

### Revisi H7: Excel milik Agen (kontrak main 24 Des 2026)

- Agen dapat mengunggah Excel sendiri; template menjadi pilihan.
- Mock mengenali alias judul dalam 10 baris pertama. Batas: sheet pertama, satu tabel, 1 MB, 200 baris data, 20 kolom.
- Tampilan memuat contoh sel, pilihan baris judul, serta kolom nama, harga, satuan dan minimal order. Kegagalan deteksi tetap membuka pemetaan manual.
- Tombol Terapkan kolom memanggil PUT /api/penyalur/saya/unggahan/{id}/kolom dan menyusun ulang pratinjau. Simpan dikunci selama pemetaan belum diterapkan.
- Harga dibaca kode dari sel, termasuk format Rupiah yang diizinkan kontrak. Satuan opsional perlu diperiksa; minimal order kosong bernilai 1.
- Pengenalan kolom dan pencocokan nama disimulasikan dengan alias/kata nama. Integrasi Gemini menjadi tanggung jawab backend; frontend tetap menggunakan bentuk HTTP kontrak baru.
- Simpan hanya mengirim nomor baris dan katalog_id. Harga lain tetap tersimpan.
- Desain mengikuti panel gelap kuning yang ada, tanpa dependensi baru atau 3D.
- Pengujian: workbook sungguhan untuk template, Excel bebas dan pemetaan ulang; komponen untuk harga read-only dan payload Simpan.

- Lokasi: `frontend/tests/`, mencerminkan `src/`.
- Wajib ada (dari rencana): `tests/lib/format.test.ts`, `tests/lib/keranjang.test.ts`, `tests/components/KartuPersetujuan.test.tsx`.
- API dipalsukan dengan msw. Tes tidak boleh memanggil backend sungguhan.
- Jalankan: `npx vitest run`.

## Selesai berarti

- Tes lulus.
- Halaman bisa dibuka di HP (Chrome Android) lewat link Vercel.
- "Tambahkan ke layar utama" muncul, dan aplikasi terbuka layar penuh.
