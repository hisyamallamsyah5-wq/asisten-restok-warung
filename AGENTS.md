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
| 22–24 Des | I1 daftar, I2 skema + data seed | S1 fondasi + deploy, S5a login + daftar warung (24 Des) | N0 belajar function calling, N1 mulai | H1 kerangka + PWA |
| 25–28 Des | S6a barang + katalog, S6b Agen (lapis 2) | S2 transaksi (25–26 Des), S3 data + banding Agen (27–28 Des) | N1 tool, N2 putaran mulai | H2 kasir + struk, H3 login, daftar, dasbor, produk |
| 29 Des – 1 Jan | S6c pengelola (lapis 2), S6d unggah Excel (lapis 3), I3 proposal | S4 persetujuan + email | N2 selesai, N3 prompt + API | H4 halaman Asisten, H5 laporan + riwayat |
| 1–3 Jan | S6e akun kasir (lapis 3), X1 uji | S5b reset demo, X1 | N3 uji skenario, N4 cocokkan nama (lapis 3), X1 | H6 halaman Agen + pengelola (lapis 2), H7 unggah + akun kasir (lapis 3), X1 |
| 4–6 Jan | I4 + X2 kumpul | perbaikan bug | perbaikan bug | poster + screenshot |

**Lapis dan titik cek:** pengerjaan dibagi tiga lapis (`docs/kontrak.md` bagian 1). Lapis berikutnya baru dimulai setelah lapis sebelumnya lulus tes. Titik cek: 28 Des, 31 Des, dan 2 Jan siang. Yang belum lulus dipotong dari lapis paling bawah.

Tugas I2 (skema dan data seed) dan S6 ada di `backend/AGENTS.md`. Tugas Isam lainnya (I1, I3, I4, X2) bukan kode, jadi hanya ada di dokumen rencana.

Saat diminta "kerjakan tugas berikutnya", cari checkbox `- [ ]` pertama di `AGENTS.md` stack yang sedang dikerjakan, dan konfirmasi dulu ke pengguna tugas mana yang dimaksud.

## Istilah

**Istilah:** di layar dan proposal, AI disebut **Asisten** dan pedagang besar disebut **Agen**. Di kode, AI memakai nama `agen` dan pedagang besar memakai nama `penyalur`. Lihat `docs/kontrak.md` bagian 0.

## Proyek

Asisten Restok Warung: aplikasi kasir (POS) berbasis web/PWA untuk warung, ditambah agen AI (Gemini) di sisi pemilik. Agen ini menyusun belanja stok, menjawab pertanyaan soal data warung, dan membuat laporan, dengan persetujuan pemilik sebelum aksi berisiko. Agen (penyalur) mengisi harga barangnya, lalu Asisten membandingkan total biaya antar-Agen untuk pemilik warung. Aplikasi ini *multi-tenant*: banyak warung dan Agen memakai satu aplikasi dan satu database, dan datanya terpisah. Pelanggan utamanya tetap pemilik warung. Proyek lomba Tech League GDGoC IPB 2026 (Software Development), dikerjakan tim 4 orang pemula.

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
- Gerbang ini mengatur aksi **agen**. Pemilik yang mengubah harga sendiri lewat form barang (`PUT /api/produk/{id}`) tidak lewat gerbang, dan agen tidak boleh memakai jalur itu.
- Jangan menambah jalan pintas, flag debug, atau endpoint yang melewati gerbang ini, walaupun diminta "untuk testing".

### Isolasi data

- Setiap query data warung disaring dengan `warung_id` dari sesi login. Aturan lengkapnya di `docs/kontrak.md` bagian 5, *Isolasi data*. Data Agen disaring dengan `penyalur_id`, juga dari sesi.
- `warung_id` dan `penyalur_id` milik pengguna tidak pernah diterima dari body, query string, URL, atau argumen tool AI.
- Data milik warung atau Agen lain dijawab 404, bukan 403.
- Fungsi atau endpoint baru yang membaca atau mengubah data warung wajib punya tes di `backend/tests/test_isolasi.py`.

### Hak akses

- Empat peran: `pengelola`, `penyalur` (Agen), `pemilik`, `kasir`. Aturannya di `docs/kontrak.md` bagian 8.
- Pengelola tidak boleh punya jalan untuk membaca omzet, stok, transaksi, laporan, atau percakapan Asisten milik warung. Jangan menambahkannya walaupun "untuk statistik".
- Hak akses selalu dicek di backend. Menyembunyikan menu di frontend saja tidak cukup.

### AI dan angka

- Harga, ongkir, stok, dan total dibaca atau dihitung kode. AI tidak pernah menjadi sumber angka, termasuk saat memproses Excel.
- Urutan rekomendasi Agen hanya dari kelengkapan barang dan total biaya. Jangan menambah pengaruh lain.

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
