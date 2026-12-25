# Spec Frontend

Pemilik: Haykal. Folder: `frontend/`. Tugas terkait: H1–H7.

**Istilah:** di layar dan proposal, AI disebut **Asisten** dan pedagang besar disebut **Agen**. Di kode, AI memakai nama `agen` dan pedagang besar memakai nama `penyalur`. Lihat `docs/kontrak.md` bagian 0. URL halaman Agen tetap `/agen`.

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
  src/components/     komponen; kasir/, asisten/, produk/, penyalur/, pengelola/ untuk komponen khusus halaman
  src/hooks/          usePollingRun
  src/lib/
    types.ts          salinan tipe bersama
    format.ts         formatRupiah, formatTanggalWIB
    api.ts            helper fetch
    keranjang.ts      keranjangReducer, linkWhatsAppStruk
  src/proxy.ts        proteksi /admin/* dan /kasir (Next.js 16, dulu middleware.ts)
  next.config.ts      rewrites /api/* ke backend
  tests/              lib/ dan components/
```

## Halaman

| Path | Akses | Isi |
|---|---|---|
| `/login` | publik | Form email + password, panggil `POST /api/auth/login`, lalu ke halaman sesuai peran (`/kasir`, `/admin`, `/agen`, `/pengelola`) |
| `/daftar` | publik | Form nama warung, wilayah, alamat, email, password, panggil `POST /api/auth/daftar`, lalu ke `/admin`. Ada peringatan jangan memasukkan data asli |
| `/kasir` | kasir + pemilik | Grid barang + cari, keranjang, Bayar (Tunai / Non-tunai), kembalian |
| `/struk/[nomor]` | publik | Struk publik (nama warung dari `nama_warung`) + tombol "Kirim via WhatsApp". Nomor tidak ada: "Struk tidak ditemukan" |
| `/admin` | pemilik | Omzet hari ini, jumlah transaksi, stok menipis, kartu "Menunggu persetujuan" |
| `/admin/produk` | pemilik | Tabel barang, tambah (dari katalog) / ubah / hapus barang, tombol "Barang diterima" |
| `/admin/agen` | pemilik | Agen yang melayani wilayah warung, perbandingan total per barang (lapis 2) |
| `/admin/pengguna` | pemilik | Daftar akun warung, tambah akun kasir (lapis 3) |
| `/daftar/agen` | publik | Form daftar Agen (lapis 2) |
| `/agen` | penyalur | Status verifikasi, profil, wilayah kirim, ongkir (lapis 2) |
| `/agen/harga` | penyalur | Tabel harga (lapis 2), unggah Excel milik sendiri dengan pilihan kolom (lapis 3) |
| `/pengelola` | pengelola | Tab Verifikasi Agen dan tab Katalog (lapis 2) |
| `/admin/asisten` | pemilik | Kotak perintah, checklist rencana, riwayat langkah, jawaban, kartu persetujuan |
| `/admin/laporan` | pemilik | Daftar laporan, isi markdown, unduh lewat `window.print()` |
| `/admin/riwayat` | pemilik | Daftar run dan keputusan setuju / tolak |

Layar kasir dirancang untuk HP tegak dulu, lalu tablet (keranjang di samping).

## Aturan

### Memanggil API

- Selalu path relatif: `fetch('/api/produk')`. Jangan menulis URL backend di kode. `next.config.ts` meneruskan `/api/*` ke `BACKEND_URL`.
- Semua request lewat helper di `src/lib/api.ts`, yang:
  - mengirim `credentials: 'include'` supaya cookie sesi ikut;
  - kalau respons tidak `ok`, membaca `{ error }` dan melempar `Error(error)`;
  - kalau status 401 di halaman admin atau kasir, mengarahkan ke `/login`.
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

### Kasir

- Jumlah di keranjang tidak boleh melebihi stok. Peringatan: `Stok <nama> tinggal <n>`.
- Error 409 dari `POST /api/transaksi` ditampilkan sebagai pesan, dan keranjang **tidak** dikosongkan.
- Setelah bayar sukses, pindah ke `/struk/<nomor_struk>`.
- Link WhatsApp: `https://wa.me/?text=` + `encodeURIComponent('Struk belanja Anda: <baseUrl>/struk/<nomor>')`.

### Halaman Asisten

- Browser membuat `run_id` dengan `crypto.randomUUID()`, kirim `POST /api/agen/run`, lalu **langsung** mulai polling. Jangan menunggu respons POST.
- `usePollingRun(runId)` memanggil `GET /api/agen/run/{id}` setiap 1000 ms dan berhenti saat status bukan `berjalan`.
- Checklist rencana diambil dari langkah berjenis `rencana`.
- Riwayat langkah: nama tool, ringkasan input dan output, bisa dibuka untuk detail.
- Kartu persetujuan:
  - Isi: aksi, Agen tujuan, daftar barang (jumlah, harga, alasan), subtotal, ongkir, total, dan budget.
  - Tombol: Tolak (wajib isi alasan), Ubah jumlah (input per barang), Setujui.
  - Setelah Setujui ditekan, tombol berubah jadi "Memproses..." dan disabled.
  - Error 400 (validasi) dan 409 (sudah diputuskan) ditampilkan di kartu.
- Status `gagal`: tampilkan pesan error dari langkah terakhir dan tombol "Coba lagi".

### Banyak warung

- Frontend tidak pernah mengirim `warung_id`. Backend mengambilnya dari cookie sesi, jadi pemanggilan API sama untuk semua warung.
- `nama_warung` dan `demo` dibaca dari `GET /api/auth/saya`. Nama warung tampil di menu admin dan layar kasir. Tombol "Reset data demo" hanya tampil kalau `demo` bernilai `true`.
- Setelah keluar atau ganti akun, kosongkan keranjang dan muat ulang data, supaya data warung sebelumnya tidak tertinggal di layar.
- Warung baru masih kosong, jadi setiap layar wajib punya tampilan kosong yang mengarahkan ke langkah berikutnya.

### Login

- `src/proxy.ts` hanya mengecek cookie `sesi` ada. Kalau tidak ada, `/admin/*`, `/kasir`, `/agen/*`, dan `/pengelola/*` diarahkan ke `/login`.
- Peran dibaca dari respons login atau `GET /api/auth/saya`. Layout `admin/`, `agen/`, dan `pengelola/` mengarahkan peran lain ke halamannya sendiri, dan link ke admin di layar kasir hanya tampil untuk pemilik.
- Pemeriksaan sungguhan dilakukan backend (401 tanpa sesi, 403 kalau peran salah).

## Sebelum backend siap

Pakai data palsu dari `src/mock/*.json` dengan bentuk persis seperti `docs/kontrak.md`. `src/lib/api.ts` membaca mock kalau `NEXT_PUBLIC_PAKAI_MOCK=1` di `.env.local`. Saat backend siap, cukup hapus variabel itu. Komponen tidak boleh diubah. Di tes, API dipalsukan dengan msw.

## Tes

- Lokasi: `frontend/tests/`, mencerminkan `src/`.
- Wajib ada (dari rencana): `tests/lib/format.test.ts`, `tests/lib/keranjang.test.ts`, `tests/components/KartuPersetujuan.test.tsx`, `tests/components/FormProduk.test.tsx`.
- API dipalsukan dengan msw. Tes tidak boleh memanggil backend sungguhan.
- Jalankan: `npx vitest run`.

## Selesai berarti

- Tes lulus.
- Halaman bisa dibuka di HP (Chrome Android) lewat link Vercel.
- "Tambahkan ke layar utama" muncul, dan aplikasi terbuka layar penuh.
