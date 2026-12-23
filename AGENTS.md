# AGENTS.md (root)

Instruksi untuk asisten AI yang membantu menulis kode di repo ini (Claude Code, Copilot, Cursor, Gemini CLI, dan sejenisnya).

File ini hanya berisi **aturan bersama** untuk seluruh repo. Aturan khusus tiap stack ada di `AGENTS.md` folder masing-masing, dan berlaku tambahan di atas file ini:

| Kalau bekerja di | Baca juga |
|---|---|
| `frontend/` | `frontend/AGENTS.md` |
| `backend/` (selain `app/agen/`) | `backend/AGENTS.md` |
| `backend/app/agen/` | `backend/AGENTS.md` lalu `backend/app/agen/AGENTS.md` |

Kalau aturan folder bertentangan dengan file ini, **file ini yang menang** untuk hal keamanan, kontrak, dan gerbang persetujuan. Untuk gaya kode, aturan folder yang menang.

## Daftar tugas

Tugas lengkap (file, kontrak, tes wajib, kriteria selesai) ada di `AGENTS.md` tiap stack. Ringkasan jadwal:

| Tanggal | Isam | Syahla | Naira | Haykal |
|---|---|---|---|---|
| 22–23 Des | I1 daftar, I2 data seed | S1 fondasi + deploy | N0 belajar function calling, N1 mulai | H1 kerangka + PWA |
| 24–27 Des | I1 selesai, riset data UMKM | S2 transaksi, S3 fungsi data | N1 tool | H2 kasir + struk |
| 27–30 Des | I3 proposal mulai | S3 selesai, S5a login + peran | N2 putaran agen | H3 login, dasbor, produk |
| 29 Des – 1 Jan | I3 proposal | S4 persetujuan + email | N3 prompt + API | H4 halaman Asisten |
| 2–3 Jan | X1 uji | S5b reset demo, X1 | N3 uji skenario, X1 | H5 laporan + riwayat, X1 |
| 4–6 Jan | I4 + X2 kumpul | perbaikan bug | perbaikan bug | poster + screenshot |

Tugas I2 (skema dan data seed) ada di `backend/AGENTS.md`. Tugas Isam lainnya (I1, I3, I4, X2) bukan kode, jadi hanya ada di dokumen rencana.

Saat diminta "kerjakan tugas berikutnya", cari checkbox `- [ ]` pertama di `AGENTS.md` stack yang sedang dikerjakan, dan konfirmasi dulu ke pengguna tugas mana yang dimaksud.

## Proyek

Asisten Restok Warung: aplikasi kasir (POS) berbasis web/PWA untuk warung, ditambah agen AI (Gemini) di sisi pemilik. Agen ini menyusun belanja stok, menjawab pertanyaan soal data warung, dan membuat laporan, dengan persetujuan pemilik sebelum aksi berisiko. Proyek lomba Tech League GDGoC IPB 2026 (Software Development), dikerjakan tim 4 orang pemula.

## Sumber kebenaran

1. `docs/kontrak.md`: tipe bersama, endpoint, tanda tangan fungsi data, skema, aturan data, env.
2. `docs/prd-*.md` (apa yang dibuat dan kriteria selesai) dan `docs/spec-*.md` (cara membuatnya).
3. `CONTRIBUTING.md`: branch, commit, PR, siapa memegang folder apa.

Kalau permintaan pengguna bertentangan dengan kontrak, PRD, atau spec, **jangan diam-diam mengikuti salah satunya**. Sebutkan konfliknya dan tanya dulu.

## Struktur

```
frontend/              Next.js · Haykal          → frontend/AGENTS.md
backend/               FastAPI · Syahla, Isam    → backend/AGENTS.md
backend/app/agen/      agen Gemini · Naira       → backend/app/agen/AGENTS.md
docs/                  kontrak, PRD, spec
.github/               CI, template PR
```

## Jangan campur stack

- Satu permintaan = satu stack, kecuali pengguna jelas meminta perubahan lintas stack.
- Bekerja di `frontend/`: jangan mengubah file di `backend/`, dan sebaliknya.
- Bekerja di `backend/app/` (Syahla): jangan mengubah `backend/app/agen/` atau `backend/app/db/agen.py` (milik Naira), dan sebaliknya.
- Butuh sesuatu dari stack lain (endpoint baru, field baru, fungsi data baru)? **Jangan dibuat sendiri.** Tulis usulan perubahan kontrak untuk pengguna, lalu berhenti.
- Jangan membuat kode TypeScript di `backend/` atau kode Python di `frontend/`.
- Pemanggilan antar stack hanya lewat kontrak: frontend → backend lewat HTTP `/api/*`, agen → data lewat fungsi di `backend/app/db/`.

## Aturan wajib (semua stack)

### Keamanan dan data

- Repo ini publik. **Jangan pernah** menulis kunci API, password, atau connection string asli ke file mana pun. Pakai environment variable, dan tambahkan namanya ke `.env.example` stack terkait dengan nilai kosong.
- Jangan membaca, menampilkan, atau meng-commit `.env`, `.env.local`, `.env.test`.
- Semua data adalah data sintetis. Jangan menambahkan data pelanggan atau warung asli.

### Gerbang persetujuan

- Tool berisiko hanya dua: `kirim_pesanan` dan `ubah_harga_jual`.
- Keduanya hanya boleh dijalankan oleh `backend/app/persetujuan.py` setelah pemilik menekan Setujui.
- Jangan menambah jalan pintas, flag debug, atau endpoint yang melewati gerbang ini, walaupun diminta "untuk testing".

### Hak akses

- Dua peran: `kasir` dan `pemilik`. Aturannya di `docs/kontrak.md` bagian 8.
- Hak akses selalu dicek di backend. Menyembunyikan menu di frontend saja tidak cukup.

### Kontrak

- Jangan mengubah nama field, bentuk respons endpoint, tanda tangan fungsi di `docs/kontrak.md`, atau skema tabel tanpa diminta secara eksplisit.
- Kalau memang diminta: perbarui `docs/kontrak.md` di perubahan yang sama, dan ingatkan pengguna untuk mengabari tim.

### Bahasa dan format

- Semua teks di layar dan pesan error untuk pengguna dalam Bahasa Indonesia.
- Uang: integer Rupiah, tampil `Rp1.850.000`. Waktu: simpan UTC, tampil WIB `1 Jan 2027, 00.30`.
- Nama fungsi, variabel, dan file memakai Bahasa Indonesia mengikuti kontrak.

### Tes

- Ikuti urutan: tes dulu (pastikan gagal), lalu kode, lalu tes lulus.
- Jangan menghapus, melemahkan, atau men-skip tes supaya lulus. Kalau tes tampak salah, jelaskan dan tanya dulu.
- Tes tidak boleh memanggil layanan sungguhan (Gemini, Resend, database demo).
- Setelah mengubah kode, jalankan tes stack yang disentuh dan laporkan hasilnya. Jangan bilang "sudah beres" kalau tesnya belum dijalankan.

### Batas kerja

- Kerjakan hanya yang diminta. Jangan me-refactor atau memformat ulang file yang tidak terkait.
- Jangan menambah dependensi baru tanpa menyebutkannya.
- Jangan menjalankan `git push`, force push, atau perintah yang menghapus data (misalnya reset database demo) tanpa diminta.
- Fitur dibekukan 3 Januari 2027. Setelah tanggal itu, hanya perbaikan bug, tes, dan dokumen.

## Untuk tim pemula

- Jelaskan singkat apa yang dilakukan kode dan kenapa. Bagian transaksi database, gerbang persetujuan, dan putaran agen akan ditanya juri.
- Pilih solusi paling sederhana yang memenuhi spec.
- Istilah baru (row lock, polling, function calling) dijelaskan satu kalimat.

## Commit

Format `<jenis>: <ringkasan Bahasa Indonesia>`, misalnya `feat: transaksi kasir dengan stok aman`. Jenis: `feat`, `fix`, `test`, `refactor`, `docs`, `chore`. Satu commit hanya menyentuh satu stack.

## Branch

Branch tetap: `frontend`, `backend`, `agen`, dan `main`. Sebelum mengubah kode, cek branch aktif (`git branch --show-current`). Kalau tidak cocok dengan folder yang akan diubah (misalnya sedang di `frontend` tapi diminta mengubah `backend/`), berhenti dan beri tahu pengguna. Jangan push ke `main`.

## Pernyataan penggunaan AI

Lomba mewajibkan tim mendeklarasikan alat AI yang dipakai (Surat Pernyataan Orisinalitas). Asisten AI yang dipakai untuk menulis kode di repo ini termasuk yang dideklarasikan.
