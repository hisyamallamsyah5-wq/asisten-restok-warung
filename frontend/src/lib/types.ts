// Tipe bersama dari docs/kontrak.md bagian 6.
export type StatusRun = 'berjalan' | 'menunggu_persetujuan' | 'selesai' | 'gagal';
export type RingkasanRun = {
  id: string;
  perintah: string;
  status: StatusRun;
  dibuat_pada: string;
  keputusan: 'disetujui' | 'ditolak' | null;
};
export type RingkasanLaporan = {
  id: string;
  periode_mulai: string;
  periode_selesai: string;
  dibuat_pada: string;
};
export type Laporan = RingkasanLaporan & { isi: string };
export type JenisLangkah = 'rencana' | 'tool' | 'jawaban' | 'persetujuan' | 'error';
export type NamaToolBerisiko = 'kirim_pesanan' | 'ubah_harga_jual';
export type Peran = 'pengelola' | 'penyalur' | 'pemilik' | 'kasir';
export type StatusPenyalur = 'menunggu' | 'terverifikasi' | 'ditolak';
export type StatusBaris = 'cocok' | 'perlu_dicek' | 'salah';

export type Sesi = { email: string; peran: Peran; warung_id: string | null; nama_warung: string | null;
  penyalur_id: string | null; nama_penyalur: string | null; demo: boolean };

export type Wilayah = { id: string; nama: string };
export type KatalogIsi = { nama: string; kategori: string; satuan: string };
export type KatalogBarang = KatalogIsi & { id: string; aktif: boolean };

export type Produk = { id: string; katalog_id: string; nama: string; kategori: string; satuan: string;
  harga_jual: number; harga_beli_terakhir: number | null; stok: number; stok_minimum: number };
export type ProdukBaru = { katalog_id: string; harga_jual: number; harga_beli_terakhir: number;
  stok: number; stok_minimum: number };
export type ProdukUbah = { harga_jual: number; harga_beli_terakhir: number; stok_minimum: number };
export type ItemKeranjang = { produk_id: string; jumlah: number };
export type Pengguna = { id: string; email: string; peran: Peran };

export type PenyalurIsi = { nama: string; telepon: string; email: string; nib: string; alamat: string };
export type PenyalurSaya = PenyalurIsi & { id: string; status: StatusPenyalur; alasan_tolak: string | null;
  aktif: boolean; dibuat_pada: string };
export type PenyalurRingkas = { id: string; nama: string; telepon: string; email: string; alamat: string; ongkir: number };
export type WilayahLayanan = { wilayah_id: string; ongkir: number };
export type HargaIsi = { harga: number; minimal_order: number };
export type HargaPenyalur = HargaIsi & { katalog_id: string; nama: string; satuan: string; diperbarui_pada: string };
export type PemetaanKolom = { baris_judul: number; nama_barang: number; harga: number; satuan: number | null; minimal_order: number | null };
export type BarisUnggahan = { nomor: number; nama_asli: string; satuan_asli: string | null; harga: number | null;
  minimal_order: number | null; katalog_id: string | null; status: StatusBaris; pesan: string | null };
export type Unggahan = { id: string; nama_berkas: string; status: 'pratinjau' | 'disimpan'; contoh: string[][]; pemetaan: PemetaanKolom | null; baris: BarisUnggahan[] };
export type PilihanBaris = { nomor: number; katalog_id: string | null };

export type KebutuhanBarang = { katalog_id: string; jumlah: number };
export type ItemPenawaran = { katalog_id: string; nama: string; satuan: string; harga: number;
  minimal_order: number; jumlah_pesan: number; subtotal: number };
export type Penawaran = { penyalur_id: string; nama_penyalur: string; items: ItemPenawaran[];
  tidak_tersedia: string[]; subtotal: number; ongkir: number; total: number };

export type LangkahAgen = { run_id: string; urutan: number; jenis: JenisLangkah;
  tool: string | null; input: unknown; output: unknown; teks: string | null; dibuat_pada: string };
export type ItemPesanan = { produk_id: string; nama: string; satuan: string; jumlah: number;
  harga_beli: number; alasan: string };
export type ArgumenKirimPesanan = { pesanan_id: string; penyalur_id: string; nama_penyalur: string;
  items: ItemPesanan[]; subtotal: number; ongkir: number; total: number; budget: number | null };
export type ArgumenUbahHarga = { produk_id: string; nama: string; harga_lama: number; harga_baru: number; alasan: string };
type AksiDasar = { id: string; run_id: string; status: 'menunggu' | 'disetujui' | 'ditolak'; alasan_tolak: string | null };
export type AksiTertunda =
  | (AksiDasar & { tool: 'kirim_pesanan'; argumen: ArgumenKirimPesanan })
  | (AksiDasar & { tool: 'ubah_harga_jual'; argumen: ArgumenUbahHarga });

export type StrukLengkap = { nama_warung: string; nomor_struk: string; dibuat_pada: string;
  metode: 'tunai' | 'non_tunai'; total: number; uang_diterima: number; kembalian: number;
  items: { nama: string; jumlah: number; harga_jual: number; subtotal: number }[] };
