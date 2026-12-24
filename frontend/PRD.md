# PRD Frontend — Asisten Restok Warung

Pemilik frontend **Haykal** · Reviewer **Isam** · Target pembekuan fitur **3 Januari 2027**

## Masalah dan tujuan

Penjaga warung perlu mencatat penjualan sambil melayani pembeli. Pemilik perlu tahu barang mana yang hampir habis dan berapa biaya belanjanya. Aplikasi menghubungkan kedua pekerjaan itu. Penjualan memperbarui stok, lalu pemilik dapat meninjau usulan restok berdasarkan data warung sebelum memutuskan pembelian.

Target kasir adalah menyelesaikan penjualan tiga barang dari HP dalam kurang dari 15 detik. Target pemilik adalah memahami isi dan alasan usulan belanja, mengubah jumlah bila perlu, lalu mengambil keputusan dari satu halaman.

## Pengguna dan alur utama

- **Kasir** membuka aplikasi di HP atau tablet, mencari barang, mengatur jumlah, mencatat pembayaran, lalu membagikan tautan struk.
- **Pembeli** membuka tautan dari WhatsApp dan membaca rincian belanja tanpa login.
- **Pemilik** login, melihat omzet dan stok menipis, lalu membuka Asisten. Untuk perintah “Siapkan belanja stok minggu ini, budget 2 juta”, layar menampilkan rencana, progres, dan usulan pesanan. Pemilik bisa mengubah jumlah, menyetujui, atau menolak dengan alasan.

## Kebutuhan dan kriteria penerimaan

P0 wajib untuk demo, P1 diutamakan setelah P0, dan P2 dikerjakan bila waktu tersedia. Nomor FE mengacu ke [PRD tim](../docs/prd-frontend.md).

| Tahap | Fitur P0 | Kriteria penerimaan |
|---|---|---|
| H1 · Kerangka dan PWA | Manifest dan ikon aplikasi, navigasi Dasbor, Produk, Asisten, Laporan, Riwayat (FE-01–02) | Kasir bisa memasang aplikasi dari Chrome Android dan membukanya langsung ke layar kasir dalam mode mandiri. |
| H2 · Kasir dan struk | Katalog dengan harga dan sisa stok, pencarian, keranjang, pembayaran tunai atau non-tunai, struk publik dan tautan WhatsApp (FE-10–15, FE-20–22) | Jumlah di keranjang dibatasi stok. Total dan kembalian sesuai transaksi. Jika dua HP membeli stok terakhir, satu transaksi berhasil dan kasir lain melihat pesan stok tanpa kehilangan keranjang. Struk menampilkan nomor, waktu WIB, barang dan rincian pembayaran. Nomor struk yang salah menampilkan “Struk tidak ditemukan”. |
| H3 · Area pemilik | Login, proteksi halaman admin, omzet dan jumlah transaksi hari ini, stok menipis, tautan persetujuan, daftar produk dan penerimaan barang (FE-30–31, FE-40–44) | Pengunjung tanpa sesi diarahkan ke login. Setelah penjualan, pemilik melihat angka dasbor yang diperbarui. Saat barang diterima, jumlah positif menambah stok dan jumlah nol atau negatif ditolak sebelum dikirim. |
| H4 · Asisten | Perintah dan tombol “Cek stok sekarang”, checklist rencana, detail langkah, jawaban agen, kartu persetujuan, validasi dan coba lagi (FE-50–59) | Progres tampil tanpa memuat ulang halaman. Sebelum setuju, pemilik melihat supplier, barang, jumlah, harga, alasan, total dan anggaran. Untuk perubahan harga, kartu memperlihatkan harga lama, harga baru dan alasan. |
| H5 · Laporan | Daftar laporan per periode dan isi laporan terformat (FE-70–71) | Pemilik dapat memilih laporan dan membaca isi yang sesuai dengan pilihannya. |

**Persetujuan pada H4** menjadi fokus demo. Pesanan ke supplier dan perubahan harga membutuhkan persetujuan eksplisit pemilik. Setelah Setujui ditekan, tombol menjadi “Memproses...” dan terkunci. Dua ketukan cepat menghasilkan satu pengiriman. Penolakan membutuhkan alasan dan agen dapat menyusun usulan baru. Jika jumlah tidak valid atau keputusan sudah tercatat, kartu menampilkan pesan dari server.

**Prioritas lanjutan.** P1 mencakup pengalihan halaman awal ke kasir, posisi keranjang sesuai perangkat, tombol Transaksi baru dan Keluar, reset data demo dengan konfirmasi, indikator agen bekerja, cetak laporan ke PDF, serta riwayat perintah dan keputusan. P2 mencakup tombol nominal tunai cepat dan pertanyaan lanjutan dalam sesi agen yang sama.

## Batas produk dan ketergantungan

Pembayaran non-tunai hanya mencatat metode bayar. Integrasi payment gateway, pemesanan online pembeli, printer thermal, operasi offline penuh, aplikasi native, serta dukungan multiwarung dan multibahasa berada di luar cakupan demo.

Frontend mengambil data dan mengirim keputusan melalui API tim. Saat endpoint belum siap, pengembangan layar dapat memakai data simulasi dengan bentuk respons yang sama. [Kontrak API](../docs/kontrak.md) · [Spesifikasi frontend](../docs/spec-frontend.md)

## Kesiapan demo

- Uji alur kasir sampai struk WhatsApp dan alur pemilik sampai keputusan restok di link Vercel dari HP dan laptop. Untuk skenario persetujuan, cek email di inbox supplier tiruan.
- Seluruh fitur P0 lulus uji alur dan tes frontend lulus. Setiap layar yang mengambil data menangani keadaan memuat, kosong, dan gagal.
- Layar kasir siap dipakai dalam kurang dari 3 detik di 4G. Tampilan dapat dipakai pada lebar 360–1440 px, tombol utama minimal 44 × 44 px, dan kontrol bisa dioperasikan lewat keyboard.
- Teks antarmuka memakai Bahasa Indonesia, harga memakai format Rupiah, dan waktu transaksi ditampilkan dalam WIB.

Urutan pengerjaan adalah H1 hingga H5. Uji lintas perangkat dijadwalkan 2–3 Januari. Screenshot dan poster disiapkan setelah pembekuan fitur. [Checklist pengerjaan frontend](AGENTS.md)
