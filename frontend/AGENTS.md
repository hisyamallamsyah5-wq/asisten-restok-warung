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

Pemilik: Haykal. Peran: membangun semua layar (PWA, Kasir, struk digital, login, Dasbor, Produk, Asisten, Laporan, Riwayat). Halaman **Asisten** paling penting karena paling banyak muncul di video demo.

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
src/components/     komponen; kasir/ dan asisten/ untuk komponen khusus halaman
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

- [ ] Tes `format.ts`:
  ```ts
  expect(formatRupiah(1850000)).toBe('Rp1.850.000');
  expect(formatRupiah(0)).toBe('Rp0');
  expect(formatTanggalWIB('2026-12-31T17:30:00Z')).toBe('1 Jan 2027, 00.30');
  ```
  Pakai `Intl.NumberFormat('id-ID')` dan `Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta' })`, lalu rapikan hasilnya (tanpa spasi setelah "Rp").
- [ ] `types.ts`: salin persis dari `docs/kontrak.md` bagian 6.
- [ ] `api.ts`: satu fungsi `api<T>(path, init?)` dengan `credentials: 'include'`. Respons tidak `ok` → baca `{ error }` → `throw new Error(error)`. Status 401 di halaman admin atau kasir → ke `/login`. Kalau `NEXT_PUBLIC_PAKAI_MOCK=1`, ambil dari `src/mock/`.
- [ ] `manifest.ts` (FE-01): sudah ada, tinggal tambahkan dua ikon di `public/`.
- [ ] `admin/layout.tsx` + `NavAdmin` (FE-02): Dasbor, Produk, Asisten, Laporan, Riwayat, Keluar.
- [ ] Selesai kalau: di Chrome Android muncul "Tambahkan ke layar utama" dan aplikasi terbuka layar penuh.
- [ ] Commit `feat: kerangka aplikasi dan PWA`.

### H2: Kasir dan struk digital (24–27 Des)

File: `src/lib/keranjang.ts`, `src/components/kasir/GridProduk.tsx`, `Keranjang.tsx`, `DialogBayar.tsx`, `src/app/kasir/page.tsx`, `src/app/struk/[nomor]/page.tsx`, `src/mock/produk.json`. Tes: `tests/lib/keranjang.test.ts`.

```ts
keranjangReducer(state: Keranjang, aksi: AksiKeranjang): Keranjang   // tambah, kurang, hapus, kosongkan
linkWhatsAppStruk(nomor: string, baseUrl: string): string
```

- [ ] Tes wajib:
  - Tambah melebihi stok: jumlah tetap, `peringatan === 'Stok Gula Pasir tinggal 1'`.
  - `total` = Σ harga_jual × jumlah.
  - `linkWhatsAppStruk('TRX-20261224-0001', 'https://contoh.vercel.app')` = `'https://wa.me/?text=' + encodeURIComponent('Struk belanja Anda: https://contoh.vercel.app/struk/TRX-20261224-0001')`.
- [ ] Layar kasir (FE-10 s.d. FE-16), memakai `GET /api/produk` dan `POST /api/transaksi`: grid barang (nama, harga, sisa stok), cari, keranjang di bawah (HP) atau samping (tablet), Bayar → Tunai / Non-tunai → uang diterima → kembalian. Error 409 ditampilkan, keranjang **tidak** dikosongkan. Sukses → `/struk/<nomor_struk>`.
- [ ] Struk (FE-20 s.d. FE-23), memakai `GET /api/struk/{nomor}`, publik: nama warung, nomor, waktu WIB, barang, total, tunai, kembalian, tombol "Kirim via WhatsApp", tombol "Transaksi baru". 404 → "Struk tidak ditemukan".
- [ ] Commit `feat: layar kasir dan struk digital`.

### H3: Login, dasbor, produk (27–29 Des)

File: `src/app/login/page.tsx`, `src/proxy.ts`, `src/app/admin/page.tsx`, `src/app/admin/produk/page.tsx`.

- [ ] `/login` (FE-30): form email + password → `POST /api/auth/login` → kasir ke `/kasir`, pemilik ke `/admin` (FE-33). Error 401 tampil "Email atau password salah".
- [ ] `src/proxy.ts` (FE-31): sudah ada untuk `/admin/*`, tambahkan `/kasir` ke `matcher`. Tanpa cookie `sesi` diarahkan ke `/login`. Ini hanya kenyamanan, keamanan sebenarnya dicek backend.
- [ ] Batas peran (FE-34): `admin/layout.tsx` membaca `GET /api/auth/saya`, kasir diarahkan ke `/kasir`. Link ke admin di layar kasir hanya tampil untuk pemilik.
- [ ] Tombol Keluar di admin dan layar kasir (FE-32): `POST /api/auth/logout` → ke `/login`.
- [ ] `/admin` (FE-40 s.d. FE-42), memakai `GET /api/dasbor`: omzet hari ini, jumlah transaksi, stok menipis, kartu "Menunggu persetujuan" yang menautkan ke Asisten.
- [ ] `/admin/produk` (FE-43, FE-44): tabel barang + tombol "Barang diterima" → input jumlah → `POST /api/produk/{id}/terima`. Jumlah ≤ 0 ditolak sebelum dikirim.
- [ ] Tombol "Reset data demo" (FE-45) dengan konfirmasi → `POST /api/demo/reset`.
- [ ] Commit `feat: login, dasbor, dan produk`.

### H4: Halaman Asisten (29 Des – 1 Jan)

File: `src/app/admin/asisten/page.tsx`, `src/hooks/usePollingRun.ts`, `src/components/asisten/KotakPerintah.tsx`, `ChecklistRencana.tsx`, `RiwayatLangkah.tsx`, `KartuPersetujuan.tsx`. Tes: `tests/components/KartuPersetujuan.test.tsx`, handler msw di `tests/msw-handlers.ts`.

```ts
usePollingRun(runId: string | null): { status: StatusRun | null; langkah: LangkahAgen[]; aksi: AksiTertunda | null }
// GET /api/agen/run/{id} tiap 1000 ms, berhenti saat status !== 'berjalan'
```

Alur: buat `run_id = crypto.randomUUID()` → `POST /api/agen/run` (balas 202 langsung) → mulai polling. Lanjut di run lama: `lanjutan: true`. Setelah Setujui atau Tolak, mulai polling lagi, karena agen melanjutkan run di background.

- [ ] Tes wajib `KartuPersetujuan`:
  - Menampilkan `Rp1.010.000` dan nama supplier (`Toko Grosir Maju`).
  - Setujui hanya bisa ditekan sekali: tombol jadi "Memproses..." dan disabled.
  - Error 400 `Validasi: jumlah harus lebih dari 0` dari server ditampilkan.
- [ ] Susunan halaman (sesuai sketsa di desain):
  1. Kotak perintah + Jalankan + tombol cepat "Cek stok sekarang" (FE-50).
  2. Checklist rencana dari langkah `jenis === 'rencana'`: ✓ selesai, ✱ berjalan (FE-51).
  3. Riwayat langkah: nama tool, ringkasan input/output, bisa dibuka-tutup (FE-52).
  4. Jawaban teks agen (FE-53).
  5. Kartu persetujuan: apa, ke siapa, barang (jumlah, harga, alasan), total, budget. Tombol **Tolak** (wajib alasan), **Ubah jumlah** (input per barang), **Setujui** (FE-54 s.d. FE-57). Untuk `ubah_harga_jual`: harga lama, harga baru, alasan (FE-59).
  6. Status `gagal`: pesan error dari langkah terakhir + "Coba lagi" (FE-58).
- [ ] Selesai kalau: perintah "Siapkan belanja stok minggu ini, budget 2 juta" menampilkan checklist → langkah demi langkah → kartu persetujuan, tanpa refresh halaman.
- [ ] Commit `feat: halaman asisten`.

### H5: Laporan, riwayat, poster (1–5 Jan)

File: `src/app/admin/laporan/page.tsx`, `src/app/admin/riwayat/page.tsx`.

- [ ] `/admin/laporan` (FE-70 s.d. FE-72), memakai `GET /api/laporan` dan `GET /api/laporan/{id}`: daftar laporan, isi dirender dari markdown, tombol Unduh lewat `window.print()`.
- [ ] `/admin/riwayat` (FE-73), memakai `GET /api/agen/run`: daftar run (perintah, waktu WIB, status, keputusan setuju / tolak).
- [ ] Rapikan tampilan untuk 3–6 screenshot proposal, bantu Isam mendesain poster 1080×1350.
- [ ] Commit `feat: laporan dan riwayat`.

### X1: Uji alur lengkap (2–3 Jan, semua orang)

Di link Vercel, dari HP dan laptop: jual 3 barang dan bagikan struk, dasbor berubah, restok sampai kartu persetujuan → Ubah jumlah → Setujui, Tolak dengan alasan, Setujui dua kali cepat, `/admin` dan `/kasir` tanpa login diarahkan ke `/login`, akun kasir tidak bisa membuka admin, `npm test` lulus.

## Dilarang di frontend

- Menulis atau mengubah file di `backend/`.
- Menulis kode Python atau SQL.
- Menghubungi Supabase, Gemini, atau Resend langsung dari browser atau server Next.js.
- Menebak bentuk respons API yang tidak ada di `docs/kontrak.md`.
