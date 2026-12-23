# Spec AI Agent

Pemilik: Naira. Folder: `backend/app/agen/`, `backend/app/db/agen.py`, `backend/app/routers/agen.py`, `backend/scripts/uji_skenario.py`. Tugas terkait: N1–N3.

## Stack

| Bagian | Pilihan |
|---|---|
| LLM | Gemini, model Flash terbaru (nama model dari env `GEMINI_MODEL`) |
| SDK | `google-genai` (Python), function calling |
| Putaran agen | ditulis sendiri, tanpa LangChain / LangGraph |
| Tes | pytest dengan model palsu |

## Konsep: otak, tangan, mandor

- **Otak** (Gemini) memilih langkah berikutnya. Otak tidak bisa membuka database.
- **Tangan** (tools) adalah fungsi Python biasa. Hanya tool yang menyentuh data.
- **Mandor** (`runner.py` + `eksekutor.py`) menjalankan tool, mengembalikan hasil ke otak, dan memegang aturan izin.

## Struktur

```
backend/app/agen/
  runner.py            jalankan_run, lanjutkan_run
  prompt.py            INSTRUKSI_SISTEM
  tools/definisi.py    DEKLARASI_TOOL, TOOL_BERISIKO
  tools/eksekutor.py   jalankan_tool
  tools/hitung.py      hitung_kebutuhan
backend/app/db/agen.py simpan/ambil run, langkah, riwayat, aksi
backend/app/routers/agen.py
```

## Daftar tool (9)

| Tool | Yang dilakukan | Memanggil | Berisiko |
|---|---|---|---|
| `tulis_rencana` | Menulis daftar langkah, tampil sebagai checklist | dicatat sebagai langkah `rencana` | tidak |
| `cek_stok` | Stok semua barang atau barang tertentu | `ambil_stok` | tidak |
| `lihat_penjualan` | Terjual, omzet, laba kotor per barang dalam periode | `ringkas_penjualan` | tidak |
| `hitung_kebutuhan` | (rata-rata harian × hari target) + stok minimum − stok | `hitung_kebutuhan` | tidak |
| `cari_harga_supplier` | Harga beli dan minimal order dari 3 supplier | `harga_supplier` | tidak |
| `buat_draft_pesanan` | Simpan draft per supplier + alasan tiap barang | `simpan_draft_pesanan` | tidak |
| `simpan_laporan` | Simpan laporan penjualan (markdown) | `simpan_laporan` | tidak |
| `kirim_pesanan` | Kirim pesanan ke email supplier | **ditunda** | **ya** |
| `ubah_harga_jual` | Ganti harga jual di kasir | **ditunda** | **ya** |

`TOOL_BERISIKO = ['kirim_pesanan', 'ubah_harga_jual']`. Tidak ada tool lain, dan tidak ada query SQL bebas.

## Kontrak

```python
# tools/eksekutor.py
HasilTool = dict  # salah satu:
#   { "ok": True, "data": ... }
#   { "ok": False, "error": "pesan" }
#   { "tertunda": AksiTertunda }
def jalankan_tool(nama: str, args: dict, ctx: dict) -> HasilTool  # ctx = { "run_id", "budget"? }

# tools/hitung.py
def hitung_kebutuhan(terjual_28_hari: int, stok: int, stok_minimum: int, hari_target: int) -> int

# runner.py
class ModelAgen(Protocol):
    def generate(self, riwayat: list) -> dict: ...  # { "panggilan": [{ "nama", "args" }]? , "teks"? }

def jalankan_run(run_id: str, pesan: str, lanjutan: bool, model: ModelAgen | None = None) -> StatusRun
def lanjutkan_run(run_id: str, hasil: dict, model: ModelAgen | None = None) -> StatusRun
# hasil = { "tool", "disetujui": bool, "hasil"?, "alasan"? }
```

`lanjutkan_run` dipanggil oleh `persetujuan.py` milik Syahla setelah Setujui atau Tolak.

## Aturan eksekutor

- Satu cabang per nama tool. Nama yang tidak dikenal mengembalikan `{ "ok": False, "error": "Tool tidak dikenal: <nama>" }`.
- Error dari fungsi data ditangkap dan dikembalikan sebagai `{ "ok": False, "error": ... }` ke otak. Run tidak boleh crash karena tool.
- `buat_draft_pesanan` menolak kalau:
  - total melebihi `ctx.budget` → error berisi `melebihi budget`;
  - ada `produk_id` yang tidak ada → error berisi `tidak ditemukan`.
- Tool berisiko **tidak pernah dijalankan** di eksekutor. Eksekutor hanya menyimpan baris `aksi_tertunda` (status `menunggu`) lalu mengembalikan `{ "tertunda": ... }`.
- `hitung_kebutuhan`: `ceil(terjual_28_hari / 28 × hari_target) + stok_minimum − stok`, hasilnya minimal 0.

## Putaran agen

1. Muat `riwayat` run (kosong untuk run baru), tambahkan pesan pemilik.
2. Ulangi, maksimal **12 langkah**:
   - Panggil `model.generate(riwayat)` dengan timeout 30 detik.
   - Ada panggilan tool:
     - `tulis_rencana` → catat langkah `rencana`.
     - Tool lain → catat langkah `tool` (input dan output), jalankan `jalankan_tool`, lalu tambahkan hasilnya ke riwayat.
     - Hasilnya `tertunda` → catat langkah `persetujuan`, simpan riwayat, set status `menunggu_persetujuan`, lalu berhenti.
   - Ada teks → catat langkah `jawaban`, set status `selesai`, lalu berhenti.
3. Lewat 12 langkah → catat langkah `error` ("Run dihentikan: lebih dari 12 langkah"), status `gagal`.
4. Error apa pun (Gemini error, timeout, format aneh) ditangkap → langkah `error` dengan pesan jelas, status `gagal`. Aplikasi tidak boleh crash.
5. Riwayat disimpan ke `run_agen.riwayat` setiap kali run berhenti, supaya bisa dilanjutkan.

## Route

- `POST /api/agen/run` `{ pesan, run_id, lanjutan }`: validasi pesan tidak kosong (400), buat baris run dengan status `berjalan`, jalankan `jalankan_run` di `BackgroundTasks`, lalu langsung balas `202 { "status": "berjalan" }`.
- `GET /api/agen/run/{id}`: `{ status, langkah: LangkahAgen[], aksi: AksiTertunda | null }`, atau 404.
- Keduanya khusus pemilik (`butuh_pemilik`): tanpa sesi 401, kasir 403.

## Instruksi sistem (`prompt.py`)

Wajib memuat:

- Peran: asisten warung untuk pemilik.
- Tugas lebih dari satu langkah: panggil `tulis_rencana` dulu.
- Data warung (stok, penjualan, harga, keuangan) wajib diambil lewat tool. Dilarang menebak angka.
- Jangan melebihi budget yang disebut pemilik.
- Pertanyaan di luar urusan warung ditolak dengan sopan.
- Jawab singkat dalam Bahasa Indonesia.
- Tanggal hari ini (WIB) disisipkan otomatis saat run dimulai.

## Tes

- Lokasi: `backend/tests/agen/`.
- Model palsu: daftar jawaban yang sudah diskenariokan, dikembalikan berurutan oleh `generate`. Tes tidak boleh memanggil Gemini sungguhan.
- Email dan fungsi data yang belum siap dipalsukan dengan monkeypatch.
- Wajib ada: tes di Tugas N1 (tool) dan N2 (putaran), termasuk tool tak dikenal, budget, barang tidak ada, run berhenti di tool berisiko, model error, dan batas 12 langkah.

## Uji skenario (Gemini sungguhan)

`python -m scripts.uji_skenario` menjalankan 5 perintah di tabel Tugas N3 dan mengecek tool yang dipanggil serta status akhirnya. Kelimanya harus lolos **3 kali berturut-turut** sebelum rekaman video.

## Selesai berarti

- `pytest tests/agen` lulus.
- Uji skenario lolos 3 kali berturut-turut.
- Alur restok dari halaman Asisten (lewat link Vercel) sampai ke kartu persetujuan.
