<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# AGENTS.md (frontend)

Berlaku untuk semua file di `frontend/`. Baca juga `AGENTS.md` di root (aturan bersama).
Blok `nextjs-agent-rules` di atas ditulis otomatis oleh Next.js: biarkan, jangan dihapus.

Pemilik: Haykal. Peran: membangun semua layar (PWA, Kasir, struk digital, daftar, login, Dasbor, Produk, Agen, Asisten, Laporan, Riwayat, halaman milik Agen, halaman pengelola). Halaman **Asisten** paling penting karena paling banyak muncul di video demo.

**Istilah:** di layar dan proposal, AI disebut **Asisten** dan pedagang besar disebut **Agen**. Di kode, AI memakai nama `agen` dan pedagang besar memakai nama `penyalur`. Lihat `docs/kontrak.md` bagian 0. URL halaman Agen tetap `/agen`.

Dokumen: `docs/kontrak.md`, `docs/prd-frontend.md`, `docs/spec-frontend.md`.

## Stack

Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4, Vitest + React Testing Library + jsdom + msw. Versi pasti di `package.json`.

Yang **tidak** dipakai: Pages Router (`pages/`), API Routes / Route Handlers untuk logika bisnis (`src/app/api/`), Server Actions yang menyentuh database, `supabase-js`, Redux, CSS Modules / styled-components, UI kit besar tanpa persetujuan tim.

Next.js 16 berbeda dari versi lama. Contoh: `middleware.ts` sekarang bernama `proxy.ts` dengan fungsi `proxy`. Sebelum memakai API Next.js yang tidak yakin, baca dokumentasi di `node_modules/next/dist/docs/`.

## Perintah

```bash
cd frontend
npm install
npm run dev          # http://localhost:3000
npm test             # Vitest
npm run lint
npm run build
```

## Struktur

```
src/app/            halaman (App Router)
src/components/     komponen; kasir/, asisten/, produk/, penyalur/, pengelola/ untuk komponen khusus halaman
src/hooks/          hooks (usePollingRun)
src/lib/            types.ts, format.ts, api.ts, keranjang.ts
src/proxy.ts        proteksi /admin/* dan /kasir
tests/              tes, mencerminkan src/
```

## Aturan kode

- **Tidak ada logika backend di sini.** Frontend tidak menyentuh database, Gemini, atau email. Semua data lewat `fetch('/api/...')`.
- Panggil API hanya lewat helper `src/lib/api.ts`, dengan path relatif `/api/...`. Jangan menulis URL backend atau `localhost:8000` di kode. Rewrites di `next.config.ts` yang meneruskan ke backend.
- Jangan membuat folder `src/app/api/`. Endpoint ada di backend Python.
- Tipe data hanya dari `src/lib/types.ts` (salinan `backend/app/schemas.py`). Hindari `any`. Jangan mengubah tipe sendiri: kalau perlu, beri tahu pengguna untuk usulan kontrak.
- Frontend **tidak pernah** mengirim `warung_id` atau `penyalur_id` milik pengguna sendiri. Backend mengambilnya dari cookie sesi. `Sesi.nama_warung` hanya untuk ditampilkan.
- Field kosong dari API bernilai `null`, bukan `undefined`.
- Uang selalu lewat `formatRupiah`, waktu lewat `formatTanggalWIB`. Jangan memformat manual.
- Komponen fungsi + hooks. Tambahkan `"use client"` hanya di komponen yang butuh state, efek, atau event handler.
- Styling dengan class Tailwind. Tidak ada file CSS baru selain `src/app/globals.css`.
- Tombol utama minimal 44 × 44 px, layar kasir dirancang untuk HP dulu.
- Tidak ada kunci API atau env rahasia di frontend. Env yang diawali `NEXT_PUBLIC_` terlihat di browser, jadi jangan dipakai untuk rahasia.

## Halaman Asisten

- `run_id` dibuat dengan `crypto.randomUUID()`. Setelah `POST /api/agen/run`, langsung polling `GET /api/agen/run/{id}` tiap 1000 ms lewat `usePollingRun`. Polling berhenti saat status bukan `berjalan`.
- Tombol Setujui dikunci (disabled, teks "Memproses...") setelah ditekan sekali.
- Frontend **tidak** menentukan boleh atau tidaknya aksi berisiko jalan. Frontend hanya mengirim keputusan pemilik ke `/api/aksi/{id}/setujui` atau `/tolak`.

## Tes

- Lokasi `tests/`, nama file `<nama>.test.ts` atau `.test.tsx`.
- API dipalsukan dengan msw. Tes tidak boleh memanggil backend sungguhan.
- Sebelum backend siap, data palsu di `src/mock/*.json` (aktif dengan `NEXT_PUBLIC_PAKAI_MOCK=1`) harus berbentuk persis seperti `docs/kontrak.md`.

## Tugas

Kerjakan berurutan. Setiap tugas: tulis tes yang gagal → jalankan, pastikan FAIL → tulis kode → tes PASS → commit → centang checkbox di sini dan di dokumen rencana. ID dalam kurung merujuk ke `docs/prd-frontend.md`.

Bergantung pada: Syahla untuk semua endpoint kecuali `/api/agen/*`, Naira untuk `/api/agen/*` dan bentuk `LangkahAgen`. Sebelum siap, pakai mock (`NEXT_PUBLIC_PAKAI_MOCK=1`, file di `src/mock/*.json`).

Setiap layar punya tiga keadaan: memuat, kosong, dan error.

### H1: Kerangka, PWA, format (22–24 Des)

File: `src/app/layout.tsx`, `src/app/manifest.ts`, `public/ikon-192.png`, `public/ikon-512.png`, `src/app/admin/layout.tsx`, `src/components/NavAdmin.tsx`, `src/lib/format.ts`, `src/lib/types.ts`, `src/lib/api.ts`. Tes: `tests/lib/format.test.ts`.

- [x] Tes `format.ts`:
  ```ts
  expect(formatRupiah(1850000)).toBe('Rp1.850.000');
  expect(formatRupiah(0)).toBe('Rp0');
  expect(formatTanggalWIB('2026-12-31T17:30:00Z')).toBe('1 Jan 2027, 00.30');
  ```
  Pakai `Intl.NumberFormat('id-ID')` dan `Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta' })`, lalu rapikan hasilnya (tanpa spasi setelah "Rp").
- [x] `types.ts`: salin persis dari `docs/kontrak.md` bagian 6.
- [x] `api.ts`: satu fungsi `api<T>(path, init?)` dengan `credentials: 'include'`. Respons tidak `ok` → baca `{ error }` → `throw new Error(error)`. Status 401 di halaman admin atau kasir → ke `/login`. Kalau `NEXT_PUBLIC_PAKAI_MOCK=1`, ambil dari `src/mock/`.
- [x] `manifest.ts` (FE-01): sudah ada, tinggal tambahkan dua ikon di `public/`.
- [x] `admin/layout.tsx` + `NavAdmin` (FE-02): Dasbor, Produk, Agen, Asisten, Laporan, Riwayat, Keluar (Akun kasir menyusul di lapis 3). Nama warung dari `GET /api/auth/saya` tampil di atas menu.
- [ ] Selesai kalau: di Chrome Android muncul "Tambahkan ke layar utama" dan aplikasi terbuka layar penuh.
- [x] Commit `feat: kerangka aplikasi dan PWA`.

### H2: Kasir dan struk digital (24–27 Des)

File: `src/lib/keranjang.ts`, `src/components/kasir/GridProduk.tsx`, `Keranjang.tsx`, `DialogBayar.tsx`, `src/app/kasir/page.tsx`, `src/app/struk/[nomor]/page.tsx`, `src/mock/produk.json`. Tes: `tests/lib/keranjang.test.ts`.

```ts
keranjangReducer(state: Keranjang, aksi: AksiKeranjang): Keranjang   // tambah, kurang, hapus, kosongkan
linkWhatsAppStruk(nomor: string, baseUrl: string): string
```

- [x] Tes wajib:
  - Tambah melebihi stok: jumlah tetap, `peringatan === 'Stok Gula Pasir tinggal 1'`.
  - `total` = Σ harga_jual × jumlah.
  - `linkWhatsAppStruk('TRX-20261224-0001-K7Q2MX', 'https://contoh.vercel.app')` = `'https://wa.me/?text=' + encodeURIComponent('Struk belanja Anda: https://contoh.vercel.app/struk/TRX-20261224-0001-K7Q2MX')`.
- [x] Layar kasir (FE-10 s.d. FE-16), memakai `GET /api/produk` dan `POST /api/transaksi`: grid barang (nama, harga, sisa stok), cari, keranjang di bawah (HP) atau samping (tablet), Bayar → Tunai / Non-tunai → uang diterima → kembalian. Error 409 ditampilkan, keranjang **tidak** dikosongkan. Sukses → `/struk/<nomor_struk>`.
- [x] Struk (FE-20 s.d. FE-23), memakai `GET /api/struk/{nomor}`, publik: nama warung (`nama_warung`), nomor, waktu WIB, barang, total, tunai, kembalian, tombol "Kirim via WhatsApp", tombol "Transaksi baru". 404 → "Struk tidak ditemukan".
- [x] Commit `feat: layar kasir dan struk digital`.

### H3: Login, daftar warung, dasbor, produk (27–29 Des)

File: `src/app/login/page.tsx`, `src/app/daftar/page.tsx`, `src/components/produk/FormProduk.tsx`, `src/proxy.ts`, `src/app/admin/page.tsx`, `src/app/admin/produk/page.tsx`. Tes: `tests/components/FormProduk.test.tsx`.

- [x] `/login` (FE-30): form email + password → `POST /api/auth/login` → kasir ke `/kasir`, pemilik ke `/admin`, Agen ke `/agen`, pengelola ke `/pengelola` (FE-33). Error 401 tampil "Email atau password salah".
- [x] `/daftar` (FE-35, FE-36): form nama warung, wilayah (pilihan dari `GET /api/wilayah`), alamat, email, password → `POST /api/auth/daftar` → ke `/admin`. Tampilkan peringatan "Versi demo lomba. Jangan masukkan data asli." Error 409 tampil "Email sudah terdaftar". Tautan bolak-balik dengan `/login`.
- [x] `src/proxy.ts` (FE-31): sudah ada untuk `/admin/*`, tambahkan `/kasir`, `/agen/:path*`, dan `/pengelola/:path*` ke `matcher`. Tanpa cookie `sesi` diarahkan ke `/login`. Ini hanya kenyamanan, keamanan sebenarnya dicek backend.
- [x] Batas peran (FE-34): `admin/layout.tsx` membaca `GET /api/auth/saya`, peran selain pemilik diarahkan ke halamannya sendiri. Link ke admin di layar kasir hanya tampil untuk pemilik.
- [x] Tombol Keluar di admin dan layar kasir (FE-32): `POST /api/auth/logout` → ke `/login`.
- [x] `/admin` (FE-40 s.d. FE-42), memakai `GET /api/dasbor`: omzet hari ini, jumlah transaksi, stok menipis, kartu "Menunggu persetujuan" yang menautkan ke Asisten.
- [x] `/admin/produk` (FE-43, FE-44): tabel barang + tombol "Barang diterima" → input jumlah → `POST /api/produk/{id}/terima`. Jumlah ≤ 0 ditolak sebelum dikirim.
- [x] `FormProduk` (FE-46, FE-47): tambah (pilih barang dari `GET /api/katalog` dengan pencarian, lalu isi harga dan stok awal, `POST /api/produk`), ubah (`PUT`, tanpa kolom stok), hapus dengan konfirmasi (`DELETE`). Tes wajib: barang belum dipilih atau harga negatif tidak dikirim, mode ubah tidak menampilkan kolom stok dan pilihan barang.
- [x] Warung baru (FE-48): dasbor dan produk yang masih kosong menampilkan langkah awal, yaitu pilih barang dari katalog → mulai jualan → minta Asisten menyiapkan belanja.
- [x] Tombol "Reset data demo" (FE-45), hanya tampil kalau `Sesi.demo` bernilai `true`, dengan konfirmasi → `POST /api/demo/reset`.
- [x] Commit `feat: login, daftar warung, dasbor, dan produk`.

### H4: Halaman Asisten (29–31 Des, lapis 1, paling penting)

File: `src/app/admin/asisten/page.tsx`, `src/hooks/usePollingRun.ts`, `src/components/asisten/KotakPerintah.tsx`, `ChecklistRencana.tsx`, `RiwayatLangkah.tsx`, `KartuPersetujuan.tsx`. Tes: `tests/components/KartuPersetujuan.test.tsx`, handler msw di `tests/msw-handlers.ts`.

```ts
usePollingRun(runId: string | null): { status: StatusRun | null; langkah: LangkahAgen[]; aksi: AksiTertunda | null }
// GET /api/agen/run/{id} tiap 1000 ms, berhenti saat status !== 'berjalan'
```

Alur: buat `run_id = crypto.randomUUID()` → `POST /api/agen/run` (balas 202 langsung) → mulai polling. Lanjut di run lama: `lanjutan: true`. Setelah Setujui atau Tolak, mulai polling lagi, karena agen melanjutkan run di background.

- [x] Tes wajib `KartuPersetujuan`:
  - Menampilkan nama Agen (`Agen Maju`), ongkir `Rp20.000`, dan total `Rp860.000`.
  - Setujui hanya bisa ditekan sekali: tombol jadi "Memproses..." dan disabled.
  - Error 400 `Validasi: jumlah harus lebih dari 0` dari server ditampilkan.
- [x] Susunan halaman (sesuai sketsa di desain):
  1. Kotak perintah + Jalankan + tombol cepat "Cek stok sekarang" (FE-50).
  2. Checklist rencana dari langkah `jenis === 'rencana'`: ✓ selesai, ✱ berjalan (FE-51).
  3. Riwayat langkah: nama tool, ringkasan input/output, bisa dibuka-tutup (FE-52).
  4. Jawaban teks agen (FE-53).
  5. Kartu persetujuan: apa, ke siapa, barang (jumlah, harga, alasan), subtotal, ongkir, total, budget. Tombol **Tolak** (wajib alasan), **Ubah jumlah** (input per barang), **Setujui** (FE-54 s.d. FE-57). Untuk `ubah_harga_jual`: harga lama, harga baru, alasan (FE-59).
  6. Status `gagal`: pesan error dari langkah terakhir + "Coba lagi" (FE-58).
- [x] Selesai kalau: perintah "Siapkan belanja stok minggu ini, budget 2 juta" menampilkan checklist → langkah demi langkah → kartu persetujuan, tanpa refresh halaman.
- [x] Commit `feat: halaman asisten`.

### H5: Laporan, riwayat, poster (1 Jan, poster s.d. 5 Jan, lapis 1)

File: `src/app/admin/laporan/page.tsx`, `src/app/admin/riwayat/page.tsx`.

- [x] `/admin/laporan` (FE-70 s.d. FE-72), memakai `GET /api/laporan` dan `GET /api/laporan/{id}`: daftar laporan, isi dirender dari markdown, tombol Unduh lewat `window.print()`.
- [x] `/admin/riwayat` (FE-73), memakai `GET /api/agen/run`: daftar run (perintah, waktu WIB, status, keputusan setuju / tolak).
- [ ] Rapikan tampilan untuk 3–6 screenshot proposal, bantu Isam mendesain poster 1080×1350.
- [x] Commit `feat: laporan dan riwayat`.

### H6: Halaman Agen dan pengelola (1–2 Jan, lapis 2)

File: `src/app/daftar/agen/page.tsx`, `src/app/agen/layout.tsx`, `src/app/agen/page.tsx`, `src/app/agen/harga/page.tsx`, `src/app/pengelola/page.tsx`, `src/app/admin/agen/page.tsx`, `src/components/penyalur/FormProfil.tsx`, `src/components/penyalur/TabelHarga.tsx`, `src/components/pengelola/TabVerifikasi.tsx`, `src/components/pengelola/TabKatalog.tsx`.

- [x] `/daftar/agen` (FE-80): nama usaha, telepon, NIB, alamat, email, password → `POST /api/auth/daftar-agen` → ke `/agen`. Peringatan data asli sama seperti `/daftar`.
- [x] `/agen` (FE-81): status verifikasi (Menunggu, Terverifikasi, Ditolak + alasan), profil, wilayah kirim dan ongkir. Sebelum mengubah nama atau NIB, beri tahu bahwa akun perlu diverifikasi ulang.
- [x] `/agen/harga` (FE-82): tabel harga, tambah dan ubah satu barang, hapus.
- [x] `/pengelola` (FE-83, FE-84): satu halaman dua tab. **Verifikasi Agen**: daftar yang menunggu, lihat harga, Setujui atau Tolak dengan alasan. **Katalog**: tambah dan ubah barang.
- [x] `/admin/agen` (FE-85): daftar Agen yang melayani wilayah warung dan perbandingan total untuk satu barang.
- [x] Commit `feat: halaman agen dan pengelola`.

### H7: Unggah Excel dan akun kasir (2–3 Jan, lapis 3)

File: `src/components/penyalur/UnggahHarga.tsx`, `src/app/admin/pengguna/page.tsx`. Tes: `tests/components/UnggahHarga.test.tsx`.

- [x] `UnggahHarga` (FE-86, FE-87, FE-89): pilih berkas Excel milik Agen sendiri, atau unduh template kalau mau. Setelah diunggah:
  1. **Pilihan kolom**: dropdown untuk Nama barang, Harga, Satuan, dan Minimal order, terisi tebakan AI. Mengganti dropdown → `PUT .../kolom` → tabel diperbarui. Kalau `pemetaan` `null`, tampilkan "Kolomnya belum dikenali. Pilih kolomnya di bawah ini." beserta isi `contoh`.
  2. **Pratinjau**: nama asli, pilihan barang katalog, satuan, harga, status dan pesannya. Baris `salah` tidak bisa disimpan.
  3. **Simpan**.
- [x] Tes wajib: harga di pratinjau tidak bisa diedit; yang dikirim saat Simpan hanya `nomor` dan `katalog_id`; `pemetaan: null` menampilkan pilihan kolom dan tombol Simpan nonaktif.
- [x] `/admin/pengguna` (FE-88): daftar akun, form tambah kasir → `POST /api/pengguna`.
- [x] Commit `feat: unggah harga dan akun kasir`.

### X1: Uji alur lengkap (2–3 Jan, semua orang)

Di link Vercel, dari HP dan laptop: jual 3 barang dan bagikan struk, dasbor berubah, restok sampai kartu persetujuan → Ubah jumlah → Setujui, Tolak dengan alasan, Setujui dua kali cepat, `/admin` dan `/kasir` tanpa login diarahkan ke `/login`, akun kasir tidak bisa membuka admin, daftar warung baru → pilih barang dari katalog → jual, Agen baru → diverifikasi → muncul di `/admin/agen`, data warung demo tidak terlihat dari warung baru, `npm test` lulus.

## Dilarang di frontend

- Menulis atau mengubah file di `backend/`.
- Menulis kode Python atau SQL.
- Menghubungi Supabase, Gemini, atau Resend langsung dari browser atau server Next.js.
- Menebak bentuk respons API yang tidak ada di `docs/kontrak.md`.
