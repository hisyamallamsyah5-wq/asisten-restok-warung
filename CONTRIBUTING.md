# Panduan Kontribusi

Berlaku untuk semua anggota tim: Isam (leader), Syahla (backend), Naira (AI agent), Haykal (frontend).

**Istilah:** di layar dan proposal, AI disebut **Asisten** dan pedagang besar disebut **Agen**. Di kode, AI memakai nama `agen` dan pedagang besar memakai nama `penyalur`. Lihat `docs/kontrak.md` bagian 0.

Sumber kebenaran: [`docs/kontrak.md`](docs/kontrak.md), lalu PRD dan spec di folder `docs/`. Kalau kode dan dokumen berbeda, dokumen yang benar, lalu kodenya yang diperbaiki.

## 1. Sebelum mulai

1. Baca [`docs/kontrak.md`](docs/kontrak.md), lalu PRD dan spec bagianmu:
   - Frontend: [`docs/prd-frontend.md`](docs/prd-frontend.md), [`docs/spec-frontend.md`](docs/spec-frontend.md)
   - Backend: [`docs/prd-backend.md`](docs/prd-backend.md), [`docs/spec-backend.md`](docs/spec-backend.md)
   - AI agent: [`docs/prd-agen.md`](docs/prd-agen.md), [`docs/spec-agen.md`](docs/spec-agen.md)
2. Siapkan environment lokal sesuai `README.md`.
3. Salin `.env.example` menjadi `.env` (backend) atau `.env.local` (frontend). Isi kuncinya dari chat pribadi tim.

## 2. Siapa memegang apa

| Folder | Pemilik | Reviewer default |
|---|---|---|
| `frontend/` | Haykal | Isam |
| `backend/app/` (selain `agen/`, `db/agen.py`) | Syahla | Naira |
| `backend/app/agen/`, `backend/app/db/agen.py` | Naira | Syahla |
| `backend/scripts/`, `backend/migrations/` | Isam (bersama Syahla) | Syahla |
| Tugas S6 di `backend/app/` (barang, katalog, Agen, pengelola, unggah Excel, akun kasir) | Isam | Syahla |
| `docs/`, `README.md`, `CONTRIBUTING.md` | Isam | siapa saja |

Mau mengubah file di folder orang lain? Kabari pemiliknya dulu di grup.

## 3. Branch

Ada empat branch tetap. Tidak ada yang push langsung ke `main`.

| Branch | Isinya | Dipakai oleh |
|---|---|---|
| `main` | Versi stabil yang di-deploy ke Vercel dan backend production | semua (hanya lewat PR) |
| `frontend` | Semua perubahan di `frontend/` | Haykal |
| `backend` | Semua perubahan di `backend/` selain `app/agen/`, termasuk `scripts/` dan `migrations/` | Syahla, Isam |
| `agen` | Perubahan di `backend/app/agen/`, `backend/app/db/agen.py`, `backend/app/routers/agen.py`, `backend/tests/agen/`, `backend/scripts/uji_skenario.py` | Naira |

Perubahan `docs/`, `README.md`, dan file di root ikut branch orang yang mengubahnya.

### Alur harian

```bash
# 1. Mulai kerja: pindah ke branch stack, ambil perubahan terbaru
git switch backend
git pull                      # perubahan teman satu branch
git pull origin main          # perubahan stack lain yang sudah masuk main

# 2. Kerja, commit kecil-kecil
git add .
git commit -m "feat: ..."

# 3. Kirim
git push
```

### Aturan supaya tidak konflik

- **Merge ke `main` sering.** Buka PR `<branch stack> → main` setiap satu tugas selesai, atau paling lambat setiap 2 hari. Branch yang lama tidak di-merge akan menumpuk konflik menjelang deadline.
- **Setelah PR di-merge, ambil lagi `main`:** `git pull origin main` di branch stack.
- **Satu branch dipakai dua orang (`backend`): selalu `git pull` sebelum mulai kerja dan sebelum `git push`.** Kalau push ditolak, jalankan `git pull` dulu, selesaikan konflik kalau ada, lalu push lagi.
- **Jangan menyentuh folder stack lain di branch-mu.** Butuh perubahan di stack lain? Minta pemiliknya.
- Jangan `git push --force` ke branch bersama.

## 4. Commit

Format: `<jenis>: <ringkasan dalam Bahasa Indonesia>`

| Jenis | Dipakai untuk |
|---|---|
| `feat` | fitur baru |
| `fix` | perbaikan bug |
| `test` | menambah atau memperbaiki tes saja |
| `refactor` | merapikan kode tanpa mengubah perilaku |
| `docs` | dokumen, README, komentar |
| `chore` | setup, dependensi, konfigurasi |

Contoh: `feat: transaksi kasir dengan stok aman`, `fix: kembalian minus saat uang pas`.

Commit kecil dan sering lebih baik daripada satu commit raksasa.

## 5. Cara kerja per tugas (tes dulu)

Setiap tugas di rencana implementasi mengikuti urutan ini:

1. Tulis tes yang gagal.
2. Jalankan, pastikan hasilnya **FAIL** (bukan error karena salah ketik).
3. Tulis kode secukupnya.
4. Jalankan lagi, pastikan **PASS**.
5. Commit, lalu centang checkbox tugas di dokumen rencana.

Perintah tes:

```bash
cd backend && pytest                 # backend + agen
cd frontend && npm test              # frontend
```

## 6. Pull request

1. Push branch stack-mu, buka PR dari branch itu ke `main`.
2. Judul PR: `<branch> → main: <ringkasan>`, misalnya `backend → main: S2 transaksi kasir`. Isi deskripsi dengan:
   - Kode tugas (misalnya S2, H4).
   - Apa yang berubah.
   - Cara mengetesnya.
   - Screenshot kalau ada perubahan tampilan.
3. Minta review ke reviewer default (tabel di atas). Minimal satu approve, dan CI (GitHub Actions) harus hijau sebelum merge.
4. Merge pakai **Create a merge commit** (bukan Squash), dan **jangan hapus branch-nya**, karena branch stack dipakai terus.
5. Setelah merge, semua orang di branch itu menjalankan `git pull origin main`.

### Checklist sebelum minta review

- [ ] Semua tes lulus di laptop sendiri.
- [ ] Tidak ada kunci API, password, atau file `.env` / `.env.local` di diff.
- [ ] Bentuk data sama dengan `docs/kontrak.md` (nama field, endpoint, kode error).
- [ ] Teks di layar dan pesan error dalam Bahasa Indonesia.
- [ ] Uang ditampilkan lewat `formatRupiah` / `format_rupiah`, waktu dalam WIB.
- [ ] Tidak ada `console.log` / `print` sisa debug.

### Checklist reviewer

- [ ] Kodenya bisa dimengerti tanpa penjelasan lisan.
- [ ] Tes benar-benar mengetes perilaku yang diminta tugas, bukan sekadar lulus.
- [ ] Kasus di bagian *Fokus review* rencana implementasi tidak rusak.
- [ ] Aksi berisiko (`kirim_pesanan`, `ubah_harga_jual`) tetap hanya lewat gerbang persetujuan.
- [ ] Setiap query data warung disaring dengan `warung_id` (atau `penyalur_id`) dari sesi, dan ada tesnya di `backend/tests/test_isolasi.py`.

## 7. Mengubah kontrak

Kontrak adalah hal yang dipakai lebih dari satu orang: tipe bersama, endpoint, tanda tangan fungsi data, skema database.

1. Usulkan di grup dulu, sebut siapa yang terdampak.
2. Setelah disepakati, ubah `docs/kontrak.md` (dan dokumen rencana di project tim) lebih dulu.
3. Baru ubah kodenya, dalam PR terpisah dengan judul `chore: ubah kontrak <apa>`.
4. Kalau tipe bersama berubah, `backend/app/schemas.py` dan `frontend/src/lib/types.ts` diubah di PR yang sama.

## 8. Rahasia dan data

- Repo ini publik. Kunci API hanya di environment variable.
- Kalau kunci tidak sengaja ter-commit: kabari grup, **langsung ganti kuncinya** di dasbor layanannya. Menghapus commit saja tidak cukup.
- Semua data adalah data sintetis. Jangan memasukkan data pelanggan atau warung asli, termasuk saat mencoba halaman `/daftar`.

## 9. Tanggal penting

| Tanggal | Batas |
|---|---|
| 3 Jan 2027 malam | Fitur dibekukan. Setelah ini hanya `fix`, `docs`, dan `test`. |
| 6 Jan 2027 20.00 WIB | Target kumpul karya (batas resmi 23.59). |
| setelah kumpul s.d. 19 Jan 2027 | Tidak ada push fitur ke `main`. Link harus tetap hidup. |

## 10. Kalau macet

Mentok lebih dari 1 jam? Tulis di grup: apa yang dicoba, error lengkapnya, dan link branch-nya. Lebih cepat ditanya daripada ditebak sendiri.
