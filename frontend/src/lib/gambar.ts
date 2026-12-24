const produk: Record<string, string> = {
  "gula pasir": "gula", "minyak goreng": "minyak", "beras medium": "beras",
  "telur ayam": "telur", "mi goreng": "mi", "susu uht": "susu",
  "kopi susu": "kopi-susu", "tepung terigu": "tepung",
};
const kategori: Record<string, string> = {
  sembako: "kategori-sembako", "bahan dapur": "kategori-bahan-dapur",
  makanan: "kategori-makanan", minuman: "kategori-minuman",
};

export function gambarProduk(nama: string, namaKategori: string) {
  const rapikan = (nilai: string) => nilai.trim().toLocaleLowerCase("id-ID");
  return `/gambar/${produk[rapikan(nama)] ?? kategori[rapikan(namaKategori)] ?? "cadangan"}.webp`;
}
