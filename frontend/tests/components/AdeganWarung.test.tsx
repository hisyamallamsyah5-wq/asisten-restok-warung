import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import AdeganWarung, { tentukanBentukBarang, type StatusRobot } from "@/components/asisten/AdeganWarung";
import type { Produk } from "@/lib/types";

const contohProduk: Produk[] = [
  { id: "p1", katalog_id: "k1", nama: "Tepung Terigu", kategori: "Bahan Dapur", satuan: "kg", harga_jual: 14000, harga_beli_terakhir: 11000, stok: 0, stok_minimum: 4 },
  { id: "p2", katalog_id: "k2", nama: "Telur Ayam", kategori: "Bahan Dapur", satuan: "butir", harga_jual: 2500, harga_beli_terakhir: 2000, stok: 3, stok_minimum: 12 },
  { id: "p3", katalog_id: "k3", nama: "Gula Pasir", kategori: "Sembako", satuan: "kg", harga_jual: 18000, harga_beli_terakhir: 15000, stok: 15, stok_minimum: 4 },
];

const server = setupServer(
  http.get("*/api/produk", () => HttpResponse.json(contohProduk)),
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(() => vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", ""));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

test("AdeganWarung memuat stok asli dan klik barang di rak mengisi perintah", async () => {
  const pilihPerintah = vi.fn();
  const pengguna = userEvent.setup();
  render(<AdeganWarung status="siap" pilihPerintah={pilihPerintah} />);

  const tombolTepung = await screen.findByRole("button", { name: /Siapkan perintah restok Tepung Terigu/ });
  expect(screen.getByRole("button", { name: /Siapkan perintah restok Telur Ayam/ })).toBeInTheDocument();
  await pengguna.click(tombolTepung);
  expect(pilihPerintah).toHaveBeenCalledWith(expect.stringContaining("Tepung Terigu"));
});

test.each<[StatusRobot, string]>([
  ["siap", "Siap"],
  ["berjalan", "Bekerja"],
  ["menunggu_persetujuan", "Menunggu setuju"],
  ["selesai", "Selesai"],
  ["gagal", "Kendala"],
])("AdeganWarung menampilkan status %s secara akurat", (status, lencana) => {
  render(
    <AdeganWarung
      status={status}
      produkAwal={contohProduk}
      pesanError={status === "gagal" ? "Koneksi timeout" : undefined}
    />,
  );
  expect(screen.getByText(lencana)).toBeVisible();
  if (status === "gagal") {
    expect(screen.getByText("Koneksi timeout")).toBeVisible();
  }
});

test("mode mini menampilkan strip ringkas dan tombol Lihat rak membuka adegan lengkap", async () => {
  const pilihPerintah = vi.fn();
  const pengguna = userEvent.setup();
  render(<AdeganWarung mode="mini" status="siap" produkAwal={contohProduk} pilihPerintah={pilihPerintah} />);

  const tombolLihat = screen.getByRole("button", { name: "Lihat rak" });
  expect(tombolLihat).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByRole("button", { name: /Siapkan perintah restok Tepung Terigu/ })).not.toBeInTheDocument();

  await pengguna.click(tombolLihat);
  expect(screen.getByRole("button", { name: "Tutup rak" })).toHaveAttribute("aria-expanded", "true");
  await pengguna.click(screen.getByRole("button", { name: /Siapkan perintah restok Tepung Terigu/ }));
  expect(pilihPerintah).toHaveBeenCalledWith(expect.stringContaining("Tepung Terigu"));
});

test("rak dikelompokkan per kategori tanpa inisial dan tombol +N lagi membuka daftar lengkap", async () => {
  const pilihPerintah = vi.fn();
  const pengguna = userEvent.setup();
  const banyakSembako: Produk[] = Array.from({ length: 8 }, (_, idx) => ({
    id: `s-${idx + 1}`,
    katalog_id: `ks-${idx + 1}`,
    nama: idx === 0 ? "Minyak Goreng" : idx === 1 ? "Mi Goreng" : `Barang Sembako ${idx + 1}`,
    kategori: "Sembako",
    satuan: "pcs",
    harga_jual: 15000,
    harga_beli_terakhir: 12000,
    stok: idx === 0 ? 0 : 10,
    stok_minimum: 4,
  }));

  render(<AdeganWarung status="siap" produkAwal={banyakSembako} pilihPerintah={pilihPerintah} />);

  // Papan nama kategori muncul, tidak ada teks inisial "MG"
  expect(screen.getAllByText("Sembako").length).toBeGreaterThanOrEqual(2);
  expect(screen.queryByText("MG")).not.toBeInTheDocument();

  // Karena kapasitas rak dinding 6, tersisa 2 barang -> "+2 lagi"
  const tombolSisa = screen.getByRole("button", { name: /Lihat 2 barang lainnya di kategori Sembako/ });
  expect(tombolSisa).toBeVisible();
  await pengguna.click(tombolSisa);

  // Dialog menampilkan seluruh 8 barang dan klik barang ke-8 mengisi perintah
  expect(screen.getByRole("dialog", { name: "Daftar barang kategori Sembako" })).toBeVisible();
  const tombolBarang8 = screen.getByRole("button", { name: /Barang Sembako 8/ });
  await pengguna.click(tombolBarang8);
  expect(pilihPerintah).toHaveBeenCalledWith(expect.stringContaining("Barang Sembako 8"));
});

test("mendukung kategori dinamis apa pun (max 6 rak, tombol kategori, bentuk sesuai jenis, dan pencarian menyorot barang)", async () => {
  const pengguna = userEvent.setup();
  // 8 kategori non-makanan + makanan (ratusan produk: 160 barang total)
  const kategoriList = [
    "ATK",
    "Plastik",
    "Minuman",
    "Beras & Tepung",
    "Perkakas",
    "Kosmetik",
    "Elektronik",
    "Otomotif",
  ];
  const ratusanProduk: Produk[] = kategoriList.flatMap((kategori, kIdx) =>
    Array.from({ length: 20 }, (_, i) => ({
      id: `p-${kIdx}-${i}`,
      katalog_id: `k-${kIdx}-${i}`,
      nama:
        kategori === "Plastik" && i === 0
          ? "Plastik Kresek Besar"
          : kategori === "Minuman" && i === 0
            ? "Air Mineral Botol"
            : kategori === "Beras & Tepung" && i === 0
              ? "Beras Pandan Wangi"
              : `${kategori} Item ${i + 1}`,
      kategori,
      satuan: "pcs",
      harga_jual: 10000,
      harga_beli_terakhir: 8000,
      // Buat kategori belakang punya kritis lebih sedikit agar Otomotif berada di luar 6 besar awal
      stok: kIdx < 6 && i === 0 ? 0 : 12,
      stok_minimum: 4,
    })),
  );

  render(<AdeganWarung status="siap" produkAwal={ratusanProduk} />);

  // Bentuk otomatis sesuai kategori/nama
  expect(tentukanBentukBarang({ nama: "Beras Pandan Wangi", kategori: "Beras & Tepung" })).toBe("karung");
  expect(tentukanBentukBarang({ nama: "Tepung Maizena", kategori: "Bahan" })).toBe("karung");
  expect(tentukanBentukBarang({ nama: "Air Mineral Botol", kategori: "Minuman" })).toBe("botol");
  expect(tentukanBentukBarang({ nama: "Plastik Kresek Besar", kategori: "Plastik" })).toBe("gulungan");
  expect(tentukanBentukBarang({ nama: "Oli Mesin", kategori: "Otomotif" })).toBe("kardus");

  // Jumlah objek barang di SVG dibatasi (<= 30 meski ada 160 produk)
  const semuaTombolBarangSvg = screen.getAllByRole("button", { name: /^Siapkan perintah restok / });
  expect(semuaTombolBarangSvg.length).toBeLessThanOrEqual(30);

  // Kategori ke-8 ("Otomotif") belum tampil di rak sampai dipilih lewat tombol kategori atau pencarian
  expect(screen.queryByRole("button", { name: /Siapkan perintah restok Otomotif Item 18/ })).not.toBeInTheDocument();

  // Cari barang spesifik di kategori Otomotif (item ke-18 yang di luar slot default) -> menyorot di rak
  const inputCari = screen.getByRole("searchbox", { name: "Cari barang di rak" });
  await pengguna.type(inputCari, "Otomotif Item 18");
  const opsi = await screen.findByRole("option", { name: /Otomotif Item 18/ });
  await pengguna.click(opsi);

  const tombolTersorot = screen.getByRole("button", { name: /Siapkan perintah restok Otomotif Item 18/ });
  expect(tombolTersorot).toHaveAttribute("data-sorot", "true");
  expect(tombolTersorot).toHaveAttribute("data-bentuk", "kardus");
});
