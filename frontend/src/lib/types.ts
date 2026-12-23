// Salinan tipe bersama dari docs/kontrak.md bagian 6.
export type Produk = {
  id: string;
  nama: string;
  kategori: string;
  satuan: string;
  harga_jual: number;
  harga_beli_terakhir: number;
  stok: number;
  stok_minimum: number;
};

export type ItemKeranjang = { produk_id: string; jumlah: number };
export type StatusRun = "berjalan" | "menunggu_persetujuan" | "selesai" | "gagal";
export type JenisLangkah = "rencana" | "tool" | "jawaban" | "persetujuan" | "error";

export type LangkahAgen = {
  run_id: string;
  urutan: number;
  jenis: JenisLangkah;
  tool: string | null;
  input: unknown;
  output: unknown;
  teks: string | null;
  dibuat_pada: string;
};

export type NamaToolBerisiko = "kirim_pesanan" | "ubah_harga_jual";

export type AksiTertunda = {
  id: string;
  run_id: string;
  tool: NamaToolBerisiko;
  argumen: Record<string, unknown>;
  status: "menunggu" | "disetujui" | "ditolak";
  alasan_tolak: string | null;
};

export type ItemPesanan = {
  produk_id: string;
  nama: string;
  jumlah: number;
  harga_beli: number;
  alasan: string;
};

export type StrukLengkap = {
  nomor_struk: string;
  dibuat_pada: string;
  metode: "tunai" | "non_tunai";
  total: number;
  uang_diterima: number;
  kembalian: number;
  items: { nama: string; jumlah: number; harga_jual: number; subtotal: number }[];
};
