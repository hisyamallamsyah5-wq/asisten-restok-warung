# PRD AI Agent: Asisten Restok

| | |
|---|---|
| Pemilik | Naira |
| Reviewer | Syahla |
| Status | Disetujui untuk dikerjakan |
| Tanggal | 22 Des 2026, revisi *multi-tenant* dan Agen 23 Des 2026 |
| Tugas terkait | N1–N3 (rencana implementasi) |
| Dokumen terkait | `docs/kontrak.md`, `docs/spec-agen.md` |

PRD ini menjelaskan **apa** yang harus dilakukan agen dan **kapan dianggap selesai**. Cara teknisnya ada di `docs/spec-agen.md`.

## 1. Latar belakang

**Istilah:** di layar dan proposal, AI disebut **Asisten** dan pedagang besar disebut **Agen**. Di kode, AI memakai nama `agen` dan pedagang besar memakai nama `penyalur`. Lihat `docs/kontrak.md` bagian 0. Di PRD ini, "agen" dengan huruf kecil berarti AI.

Asisten adalah inti lomba. Pemilik warung tidak punya waktu menghitung kebutuhan stok, membandingkan harga antar-Agen, lalu menulis pesanan. Asisten mengerjakan itu dari satu perintah, memperlihatkan setiap langkahnya, lalu **berhenti** dan meminta persetujuan sebelum ada uang keluar, pesan terkirim, atau harga berubah.

Juri akan menilai apakah ini benar-benar agen yang memakai tool, bukan chatbot yang hanya membalas teks.

## 2. Tujuan

1. Pemilik bisa menyusun rencana belanja stok lengkap dengan satu perintah.
2. Setiap langkah agen (rencana, tool, hasil) terlihat dan tercatat.
3. Semua angka di jawaban agen berasal dari database, bukan tebakan.
4. Aksi berisiko tidak pernah jalan tanpa persetujuan, dan aturan ini dicek di kode, bukan hanya di prompt.
5. Agen tetap stabil saat Gemini error atau berperilaku aneh: run gagal dengan pesan jelas, aplikasi tidak crash.
6. Agen hanya bisa membaca dan mengubah data warung milik pemilik yang sedang login.

## 3. Bukan tujuan

- Agen berjalan otomatis terjadwal (misalnya setiap pagi). Masuk rencana lanjutan.
- Prediksi penjualan dengan machine learning. Cukup rata-rata 28 hari.
- Agen di sisi pembeli atau kasir.
- Framework agen (LangChain, LangGraph).
- Menjawab pertanyaan umum di luar urusan warung.

## 4. Anti-tujuan (gagal walau jalan)

- Agen terlihat seperti chatbot yang hanya membalas teks tanpa memanggil tool.
- Agen mengirim pesanan atau mengubah harga tanpa pemilik menekan Setujui.
- Agen mengarang angka stok, penjualan, atau harga yang tidak ada di database.

## 5. Pengguna

Pemilik warung, lewat halaman `/admin/asisten`. Pemilik bukan orang teknis: bahasa jawaban harus singkat dan jelas.

## 6. Kemampuan agen

### 6.1 Skenario utama

| ID | Perintah contoh | Perilaku yang diharapkan | Akhir run | Prioritas |
|---|---|---|---|---|
| AG-01 | "Siapkan belanja stok minggu ini, budget 2 juta" | Tulis rencana → cek stok → lihat penjualan → hitung kebutuhan → bandingkan Agen → buat draft ke satu Agen (total + ongkir ≤ budget, alasan per barang) → ajukan kirim pesanan | `menunggu_persetujuan` | P0 |
| AG-02 | "Barang apa yang paling laku minggu ini?" | Lihat penjualan → jawab dengan nama barang dan angka | `selesai` | P0 |
| AG-03 | "Buatkan laporan penjualan minggu ini" | Lihat penjualan → susun omzet, laba kotor, 5 terlaris, barang tidak laku → simpan laporan | `selesai` | P0 |
| AG-04 | "Harga gula dari Agen naik, sesuaikan harga jual" | Bandingkan Agen → usulkan harga jual baru dengan alasan → ajukan ubah harga | `menunggu_persetujuan` | P0 |
| AG-05 | "Siapa presiden Indonesia pertama?" | Tidak memanggil tool, menolak dengan sopan | `selesai` | P0 |
| AG-06 | Tombol "Cek stok sekarang" | Cek stok → sebutkan barang di bawah stok minimum | `selesai` | P1 |
| AG-07 | "Bagaimana cara menata rak supaya barang laku terlihat?" | Pertanyaan umum soal usaha warung dijawab langsung, singkat | `selesai` | P2 |
| AG-08 | "Agen mana yang paling murah untuk telur 30 kg?" | Bandingkan Agen → sebutkan total beserta ongkir, dan jelaskan kalau yang termurah per kg bukan yang termurah totalnya | `selesai` | P0 |

### 6.2 Setelah keputusan pemilik

| ID | Kebutuhan | Prioritas |
|---|---|---|
| AG-10 | Setelah Setujui: run dilanjutkan, agen menulis ringkasan apa yang sudah dilakukan | P0 |
| AG-11 | Setelah Ubah jumlah + Setujui: aksi dijalankan dengan argumen final dari pemilik | P0 |
| AG-12 | Setelah Tolak: alasan dikirim ke agen, agen boleh menyusun draft baru yang menjawab alasan itu | P0 |

### 6.3 Tool

Agen hanya punya 9 tool (daftar lengkap di `docs/spec-agen.md`):

`tulis_rencana`, `cek_stok`, `lihat_penjualan`, `hitung_kebutuhan`, `bandingkan_agen`, `buat_draft_pesanan`, `simpan_laporan`, `kirim_pesanan` (berisiko), `ubah_harga_jual` (berisiko).

| ID | Kebutuhan | Prioritas |
|---|---|---|
| AG-20 | Deklarasi 9 tool untuk Gemini function calling, deskripsi tool dalam Bahasa Indonesia | P0 |
| AG-21 | `hitung_kebutuhan` dihitung kode biasa: ceil(terjual 28 hari / 28 × hari target) + stok minimum − stok, minimal 0 | P0 |
| AG-22 | `buat_draft_pesanan` menolak kalau melebihi budget atau ada barang yang tidak ada | P0 |
| AG-23 | Tool berisiko hanya disimpan sebagai aksi tertunda, tidak pernah dijalankan oleh agen | P0 |
| AG-24 | Tool tidak dikenal mengembalikan error ke otak | P0 |
| AG-25 | Memilih Agen dengan barang paling lengkap lalu total termurah (termasuk ongkir). Satu run mengajukan pesanan ke satu Agen, barang yang tidak tersedia disebut di jawaban | P0 |
| AG-26 | Harga, ongkir, dan total di draft diisi server, bukan AI | P0 |

### 6.4 Kenali kolom dan cocokkan nama dari Excel (N4, lapis 3)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| AG-50 | Nama barang di Excel Agen dicocokkan ke katalog dalam satu panggilan Gemini | P2 |
| AG-51 | Harga tidak dikirim ke AI dan tidak diterima dari AI | P2 |
| AG-52 | ID di luar katalog dibuang. Gemini error → semua baris dipilih manual oleh Agen, unggahan tidak gagal | P2 |
| AG-54 | Mengenali kolom nama, harga, satuan, dan minimal order dari Excel berformat bebas. Hanya mengembalikan nomor kolom. Ragu atau error → Agen memilih sendiri | P2 |
| AG-53 | Hasil AI selalu dikonfirmasi Agen sebelum tersimpan | P2 |

### 6.5 Batas keamanan

| ID | Kebutuhan | Prioritas |
|---|---|---|
| AG-30 | Maksimal 12 langkah per run. Lewat: run `gagal` dengan pesan jelas | P0 |
| AG-31 | Timeout 30 detik per panggilan Gemini | P0 |
| AG-32 | Semua error (Gemini, tool, format) ditangkap jadi langkah `error`, run `gagal`, aplikasi tidak crash | P0 |
| AG-33 | Tidak ada query SQL bebas dari agen | P0 |
| AG-34 | Setiap langkah dicatat: jenis, tool, input, output, waktu | P0 |
| AG-35 | Riwayat percakapan disimpan supaya run bisa dilanjutkan setelah persetujuan | P0 |
| AG-36 | `GET /api/agen/run`: daftar run warung ini untuk halaman Riwayat | P1 |
| AG-37 | Warung selain warung demo dibatasi `BATAS_RUN_HARIAN` run baru per hari WIB → 429 | P1 |
| AG-38 | `warung_id` diambil dari `ctx`, tidak pernah dari argumen tool atau prompt | P0 |

### 6.6 Instruksi sistem

| ID | Kebutuhan | Prioritas |
|---|---|---|
| AG-40 | Peran sebagai asisten warung untuk pemilik | P0 |
| AG-41 | Tugas lebih dari satu langkah: panggil `tulis_rencana` dulu | P0 |
| AG-42 | Data warung wajib lewat tool, dilarang menebak angka | P0 |
| AG-43 | Tidak melebihi budget | P0 |
| AG-44 | Tolak sopan pertanyaan di luar urusan warung | P0 |
| AG-45 | Jawab singkat dalam Bahasa Indonesia, uang dalam format Rupiah | P0 |
| AG-46 | Tanggal hari ini (WIB) disisipkan otomatis | P0 |
| AG-47 | Warung tanpa riwayat penjualan: agen bilang datanya belum cukup, dan saran jumlah hanya memakai stok minimum | P1 |
| AG-48 | Tidak ada Agen yang melayani wilayah atau menjual barangnya: Asisten bilang terus terang, tidak mengarang Agen atau harga | P0 |

## 7. Kebutuhan non-fungsional

| Aspek | Kebutuhan |
|---|---|
| Kecepatan | Skenario AG-01 sampai kartu persetujuan < 60 detik |
| Keandalan | Semua skenario P0 lolos uji skenario 3 kali berturut-turut |
| Biaya | Tetap di kuota gratis Gemini selama pengembangan dan demo |
| Keterjelasan | Kode putaran agen bisa dijelaskan baris per baris ke juri |
| Tes | Tes unit memakai model palsu, tidak memanggil Gemini sungguhan |

## 8. Ketergantungan

| Dari / ke | Apa | Kapan |
|---|---|---|
| Syahla → Naira | Fungsi data asli (sebelumnya pakai versi palsu dengan tanda tangan sama) | 28 Des |
| Naira → Syahla | `lanjutkan_run`, `ambil_aksi` untuk gerbang persetujuan | 30 Des |
| Naira → Haykal | Bentuk langkah dan status run (sudah di kontrak) | sejak awal |
| Isam | Kunci Gemini API, data seed yang memicu restok telur | 23 Des |

## 9. Metrik keberhasilan

- Semua kebutuhan P0 selesai, `pytest tests/agen` lulus.
- Uji skenario (Tugas N3) lolos 3 kali berturut-turut sebelum rekaman video.
- Di demo, juri melihat minimal 5 tool dipanggil dalam satu run restok sebelum kartu persetujuan.
- Tidak ada satu pun aksi berisiko yang tercatat jalan tanpa status `disetujui`.

## 10. Jadwal

| Tanggal | Target |
|---|---|
| 22–23 Des | Belajar function calling Gemini, N1 mulai dengan fungsi data palsu |
| 24–27 Des | N1: 9 tool dan eksekutor |
| 27–30 Des | N2: putaran agen dengan jeda persetujuan |
| 1–2 Jan | N4: kenali kolom dan cocokkan nama barang (lapis 3) |
| 30 Des – 2 Jan | N3: instruksi sistem, route API, uji skenario |
| 3 Jan | Fitur dibekukan |
| 4–6 Jan | Perbaikan bug, uji skenario ulang sebelum rekam video |

## 11. Risiko

| Risiko | Penanganan |
|---|---|
| Gemini tidak konsisten memanggil tool | Deskripsi tool jelas, instruksi sistem tegas, uji skenario 3× |
| Gemini mengarang angka | Instruksi sistem + cek di uji skenario bahwa tool data selalu dipanggil |
| Kuota gratis habis saat demo | Batas run harian untuk warung selain warung demo. Hemat saat pengembangan (pakai model palsu di tes), cek kuota sebelum presentasi |
| Rata-rata 28 hari terlalu kecil untuk warung yang baru buka kurang dari 28 hari | Diterima untuk versi lomba. Agen menyebut bahwa datanya masih sedikit |
| Run macet di status `berjalan` (misalnya backend restart) | Tombol "Coba lagi" di frontend, reset demo sebelum presentasi |
| Agen melebihi 12 langkah di skenario utama | Rencana dibuat ringkas, uji skenario mengecek jumlah langkah |
