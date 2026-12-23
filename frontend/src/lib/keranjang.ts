import type { Produk } from "./types";

type BarisKeranjang = { produk: Produk; jumlah: number };

export type Keranjang = {
  items: BarisKeranjang[];
  total: number;
  peringatan: string | null;
};

export type AksiKeranjang =
  | { jenis: "tambah"; produk: Produk }
  | { jenis: "kurang" | "hapus"; produkId: string }
  | { jenis: "kosongkan" };

export const keranjangAwal: Keranjang = { items: [], total: 0, peringatan: null };

export function keranjangReducer(keranjang: Keranjang, aksi: AksiKeranjang): Keranjang {
  if (aksi.jenis === "kosongkan") return keranjangAwal;

  let items: BarisKeranjang[];
  if (aksi.jenis === "tambah") {
    const produk = aksi.produk;
    const baris = keranjang.items.find((item) => item.produk.id === produk.id);
    const jumlah = (baris?.jumlah ?? 0) + 1;
    if (jumlah > produk.stok) {
      return { ...keranjang, peringatan: `Stok ${produk.nama} tinggal ${produk.stok}` };
    }

    items = baris
      ? keranjang.items.map((item) => item === baris ? { produk, jumlah } : item)
      : [...keranjang.items, { produk, jumlah }];
  } else {
    items = keranjang.items.flatMap((item) => {
      if (item.produk.id !== aksi.produkId) return [item];
      if (aksi.jenis === "hapus" || item.jumlah === 1) return [];
      return [{ ...item, jumlah: item.jumlah - 1 }];
    });
  }

  return {
    items,
    total: items.reduce((total, { produk, jumlah }) => total + produk.harga_jual * jumlah, 0),
    peringatan: null,
  };
}

export function linkWhatsAppStruk(nomor: string, baseUrl: string): string {
  const tautan = `${baseUrl.replace(/\/$/, "")}/struk/${encodeURIComponent(nomor)}`;
  return `https://wa.me/?text=${encodeURIComponent(`Struk belanja Anda: ${tautan}`)}`;
}
