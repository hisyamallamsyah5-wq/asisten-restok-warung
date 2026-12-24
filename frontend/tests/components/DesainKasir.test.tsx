import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import KasirPage from "@/app/kasir/page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
const produk = [
  { id: "gula", katalog_id: "kg", nama: "Gula Pasir", kategori: "Sembako", satuan: "kg", harga_jual: 18000, harga_beli_terakhir: 15000, stok: 2, stok_minimum: 1 },
  { id: "susu", katalog_id: "ks", nama: "Susu UHT", kategori: "Minuman", satuan: "kotak", harga_jual: 6500, harga_beli_terakhir: 5000, stok: 3, stok_minimum: 1 },
];
const server = setupServer(
  http.get("*/api/auth/saya", () => HttpResponse.json({ peran: "pemilik", nama_warung: "Warung Uji", demo: true })),
  http.get("*/api/produk", () => HttpResponse.json(produk)),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => { cleanup(); server.resetHandlers(); vi.unstubAllEnvs(); });
afterAll(() => server.close());

test("filter kategori dan pencarian tidak menghilangkan isi keranjang", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "");
  const pengguna = userEvent.setup();
  render(<KasirPage />);
  await pengguna.click(await screen.findByRole("button", { name: "Tambah Gula Pasir ke keranjang" }));
  await pengguna.click(screen.getByRole("button", { name: "Minuman" }));
  expect(screen.queryByRole("button", { name: "Tambah Gula Pasir ke keranjang" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Tambah Susu UHT ke keranjang" })).toBeVisible();
  expect(within(screen.getByRole("region", { name: "Keranjang" })).getByText("Gula Pasir")).toBeVisible();
  await pengguna.type(screen.getByRole("searchbox", { name: "Cari barang" }), "gula");
  expect(screen.getByText("Barang tidak ditemukan")).toBeVisible();
});

test("keranjang HP membuka dialog dan memakai jumlah transaksi yang sama", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "");
  const pengguna = userEvent.setup();
  render(<KasirPage />);
  await pengguna.click(await screen.findByRole("button", { name: "Tambah Gula Pasir ke keranjang" }));
  await pengguna.click(screen.getByRole("button", { name: /Lihat keranjang/ }));
  const dialog = screen.getByRole("dialog", { name: "Keranjang belanja" });
  expect(within(dialog).getByText("Total").nextElementSibling).toHaveTextContent("Rp18.000");
  await pengguna.click(within(dialog).getByRole("button", { name: "Tambah jumlah Gula Pasir" }));
  expect(within(dialog).getByText("2 barang")).toBeVisible();
  await pengguna.click(within(dialog).getByRole("button", { name: "Bayar" }));
  expect(screen.getByRole("dialog", { name: "Pembayaran" })).toBeVisible();
  expect(screen.queryByRole("dialog", { name: "Keranjang belanja" })).not.toBeInTheDocument();
});
