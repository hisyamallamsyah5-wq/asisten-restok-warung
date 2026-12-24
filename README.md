# Asisten Restok Warung

Aplikasi kasir (POS) berbasis web untuk warung, bisa dipasang di HP sebagai PWA, dengan asisten AI untuk pemilik. Kasir mencatat penjualan dan memberi struk digital. Asisten Restok (agen AI berbasis Gemini) membaca stok dan penjualan, menyusun rencana belanja ke Agen, membuat laporan, lalu **berhenti dan minta persetujuan pemilik** sebelum ada pesanan terkirim atau harga berubah.

Warung atau grosiran membeli stok dari **Agen** (penyalur), lalu menjualnya ke warga di daerahnya. Agen mengisi harga, minimal order, dan ongkir. Asisten membandingkan total biaya antar-Agen, bukan hanya harga per barang.

Satu aplikasi dipakai banyak warung dan Agen (*multi-tenant*), dan data masing-masing terpisah.

**Istilah:** di layar dan proposal, AI disebut **Asisten** dan pedagang besar disebut **Agen**. Di kode, AI memakai nama `agen` dan pedagang besar memakai nama `penyalur`. Lihat `docs/kontrak.md` bagian 0.

Tech League GDGoC IPB 2026 · Kategori Software Development.

> README ini masih versi kerja tim. README final dengan 9 bagian wajib lomba disusun Isam di Tugas I4.

## Dokumen

| Dokumen | Isi |
|---|---|
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Branch, commit, PR, siapa memegang folder apa |
| [`AGENTS.md`](AGENTS.md) | Aturan bersama untuk asisten AI yang membantu menulis kode. Aturan per stack: [`frontend/AGENTS.md`](frontend/AGENTS.md), [`backend/AGENTS.md`](backend/AGENTS.md), [`backend/app/agen/AGENTS.md`](backend/app/agen/AGENTS.md) |
| [`docs/kontrak.md`](docs/kontrak.md) | Kontrak bersama: tipe, endpoint, fungsi data, skema, env |
| [`docs/prd-frontend.md`](docs/prd-frontend.md) · [`docs/spec-frontend.md`](docs/spec-frontend.md) | Frontend (Haykal) |
| [`docs/prd-backend.md`](docs/prd-backend.md) · [`docs/spec-backend.md`](docs/spec-backend.md) | Backend (Syahla, Isam) |
| [`docs/prd-agen.md`](docs/prd-agen.md) · [`docs/spec-agen.md`](docs/spec-agen.md) | AI agent (Naira) |

PRD menjelaskan **apa** yang dibuat dan kapan dianggap selesai. Spec menjelaskan **bagaimana** membuatnya.

## Tech stack

| Bagian | Pilihan |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, PWA |
| Backend | Python 3.12, FastAPI, SQLAlchemy 2 (Core), psycopg 3 |
| Database | Supabase (Postgres) |
| AI | Gemini API (function calling) lewat `google-genai` |
| Email | Resend |
| Tes | Vitest + React Testing Library (frontend), pytest (backend) |
| Deploy | Vercel (frontend), layanan backend Python (lihat `docs/kontrak.md` bagian 12) |

## Struktur repo

```
.
├── frontend/              Next.js · Haykal
│   ├── src/app/           halaman: daftar, login, kasir, struk, admin/* (pemilik), agen/* (Agen), pengelola
│   ├── src/components/    komponen (kasir/, asisten/, produk/, penyalur/, pengelola/)
│   ├── src/hooks/         usePollingRun
│   ├── src/lib/           types, format, api, keranjang
│   ├── src/proxy.ts       proteksi /admin/* dan /kasir
│   ├── tests/             Vitest
│   └── next.config.ts     rewrites /api/* → backend
├── backend/               FastAPI · Syahla, Naira, Isam
│   ├── app/routers/       endpoint HTTP
│   ├── app/db/            query database
│   ├── app/agen/          Asisten: putaran, 9 tool, pencocokan nama (Naira)
│   ├── migrations/        skema SQL
│   ├── scripts/           data seed, uji skenario (Isam, Naira)
│   └── tests/             pytest
├── docs/                  kontrak, PRD, spec
├── .github/               CI + template PR
└── docker-compose.yml     Postgres lokal untuk tes (opsional)
```

## Prasyarat

- Node.js 20.9 atau lebih baru (disarankan 22)
- Python 3.12
- Git
- Akun: Supabase (2 proyek: utama dan tes), Gemini API, Resend. Kuncinya dibagikan lewat chat pribadi tim.
- Opsional: Docker, untuk Postgres lokal saat tes

## Menjalankan di laptop

### 1. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # Windows: copy .env.example .env, lalu isi nilainya
uvicorn app.main:app --reload --port 8000
```

Cek: buka http://localhost:8000/api/sehat, hasilnya `{"ok": true}`.

Skema database (sekali saja, setelah `001_skema.sql` ditulis): jalankan isinya di **SQL Editor** Supabase, lalu `python -m scripts.seed`.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env.local         # Windows: copy .env.example .env.local
npm run dev
```

Buka http://localhost:3000. Halaman awal ke `/kasir`, dan diarahkan ke `/login` kalau belum masuk (setelah tugas login selesai).

### 3. Tes

```bash
cd backend && pytest
cd frontend && npm test
```

## Deploy

- **Frontend (Vercel):** import repo, isi **Root Directory** dengan `frontend`, tambahkan env `BACKEND_URL` berisi URL backend production.
- **Backend:** lihat `docs/kontrak.md` bagian 12. Semua env dari `backend/.env.example` diisi di dasbor hosting.

## Aturan singkat

- Jangan commit `.env`, `.env.local`, atau kunci API apa pun.
- Kerja di branch stack (`frontend`, `backend`, `agen`), merge ke `main` lewat PR yang di-approve satu orang, paling lambat setiap 2 hari.
- Semua data adalah data sintetis.

Detailnya ada di [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Hak akses

| Peran | Bisa |
|---|---|
| Kasir | Mencatat penjualan, memberi struk, melihat stok dan harga jual |
| Pemilik | Semua akses kasir, ditambah harga beli, omzet, laba, kelola barang, melihat dan membandingkan Agen, akun kasir, terima barang, Asisten, laporan, dan persetujuan |
| Agen | Mengisi profil, wilayah kirim, ongkir, dan harganya sendiri |
| Pengelola | Memverifikasi Agen dan mengelola katalog barang. Tidak bisa melihat omzet atau transaksi warung |

Semua akses hanya berlaku untuk data milik akun itu. Pembeli membuka struk tanpa login. Rinciannya di [`docs/kontrak.md`](docs/kontrak.md) bagian 8.

## Tim

| Nama | Peran |
|---|---|
| Isam | Leader |
| Syahla | Backend |
| Naira | AI agent |
| Haykal | Frontend |

## Lisensi

[MIT](LICENSE).
