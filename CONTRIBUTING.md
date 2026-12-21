# Panduan Kontribusi

Berlaku untuk semua anggota tim: Isam (leader), Syahla (backend), Naira (AI agent), Haykal (frontend).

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
| `docs/`, `README.md`, `CONTRIBUTING.md` | Isam | siapa saja |

Mau mengubah file di folder orang lain? Kabari pemiliknya dulu di grup.

## 3. Branch

- `main` selalu bisa di-deploy. Tidak boleh push langsung ke `main`.
- Nama branch: `<bagian>/<kode-tugas>-<ringkas>`, huruf kecil, pakai tanda hubung.
  - `fe/h2-layar-kasir`
  - `be/s2-transaksi`
  - `ai/n1-tool-agen`
  - `docs/i3-proposal`
- Satu branch untuk satu tugas (atau satu bagian tugas). Jangan menumpuk banyak fitur di satu branch.
- Sebelum membuka PR, ambil perubahan terbaru dari `main`:
  ```bash
  git checkout main
  git pull
  git checkout fe/h2-layar-kasir
  git merge main
  ```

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

1. Push branch, buka PR ke `main`.
2. Judul PR sama dengan format commit. Isi deskripsi dengan:
   - Kode tugas (misalnya S2, H4).
   - Apa yang berubah.
   - Cara mengetesnya.
   - Screenshot kalau ada perubahan tampilan.
3. Minta review ke reviewer default (tabel di atas). Minimal satu approve, dan CI (GitHub Actions) harus hijau sebelum merge.
4. Merge pakai **Squash and merge**, lalu hapus branch-nya.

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

## 7. Mengubah kontrak

Kontrak adalah hal yang dipakai lebih dari satu orang: tipe bersama, endpoint, tanda tangan fungsi data, skema database.

1. Usulkan di grup dulu, sebut siapa yang terdampak.
2. Setelah disepakati, ubah `docs/kontrak.md` (dan dokumen rencana di project tim) lebih dulu.
3. Baru ubah kodenya, dalam PR terpisah dengan judul `chore: ubah kontrak <apa>`.
4. Kalau tipe bersama berubah, `backend/app/schemas.py` dan `frontend/src/lib/types.ts` diubah di PR yang sama.

## 8. Rahasia dan data

- Repo ini publik. Kunci API hanya di environment variable.
- Kalau kunci tidak sengaja ter-commit: kabari grup, **langsung ganti kuncinya** di dasbor layanannya. Menghapus commit saja tidak cukup.
- Semua data adalah data sintetis. Jangan memasukkan data pelanggan atau warung asli.

## 9. Tanggal penting

| Tanggal | Batas |
|---|---|
| 3 Jan 2027 malam | Fitur dibekukan. Setelah ini hanya `fix`, `docs`, dan `test`. |
| 6 Jan 2027 20.00 WIB | Target kumpul karya (batas resmi 23.59). |
| setelah kumpul s.d. 19 Jan 2027 | Tidak ada push fitur ke `main`. Link harus tetap hidup. |

## 10. Kalau macet

Mentok lebih dari 1 jam? Tulis di grup: apa yang dicoba, error lengkapnya, dan link branch-nya. Lebih cepat ditanya daripada ditebak sendiri.
