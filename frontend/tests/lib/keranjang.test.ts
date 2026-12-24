import { expect, test } from "vitest";
import { keranjangAwal, keranjangReducer, linkWhatsAppStruk } from "@/lib/keranjang";
import type { Produk } from "@/lib/types";

const gula: Produk = {
  id: "gula",
  katalog_id: "katalog-gula",
  nama: "Gula Pasir",
  kategori: "Sembako",
  satuan: "kg",
  harga_jual: 18000,
  harga_beli_terakhir: 15000,
  stok: 1,
  stok_minimum: 1,
};
const minyak: Produk = { ...gula, id: "minyak", nama: "Minyak Goreng", harga_jual: 19000, stok: 5 };

test("mempertahankan jumlah ketika permintaan melebihi stok", () => {
  const awal = keranjangReducer(keranjangAwal, { jenis: "tambah", produk: gula });
  const hasil = keranjangReducer(awal, { jenis: "tambah", produk: gula });

  expect(hasil.items[0].jumlah).toBe(1);
  expect(hasil.peringatan).toBe("Stok Gula Pasir tinggal 1");
});

test("menghitung total setelah barang ditambah, dikurangi, dihapus, dan dikosongkan", () => {
  let keranjang = keranjangReducer(keranjangAwal, { jenis: "tambah", produk: gula });
  keranjang = keranjangReducer(keranjang, { jenis: "tambah", produk: minyak });
  keranjang = keranjangReducer(keranjang, { jenis: "tambah", produk: minyak });
  expect(keranjang.total).toBe(56000);

  keranjang = keranjangReducer(keranjang, { jenis: "kurang", produkId: minyak.id });
  expect(keranjang.total).toBe(37000);
  keranjang = keranjangReducer(keranjang, { jenis: "hapus", produkId: gula.id });
  expect(keranjang.total).toBe(19000);
  expect(keranjangReducer(keranjang, { jenis: "kosongkan" })).toEqual(keranjangAwal);
});

test("menyusun tautan struk WhatsApp", () => {
  const nomor = "TRX-20261224-0001-K7Q2MX";
  const asal = "https://contoh.vercel.app";
  expect(linkWhatsAppStruk(nomor, asal)).toBe(
    "https://wa.me/?text=" + encodeURIComponent(`Struk belanja Anda: ${asal}/struk/${nomor}`),
  );
});
