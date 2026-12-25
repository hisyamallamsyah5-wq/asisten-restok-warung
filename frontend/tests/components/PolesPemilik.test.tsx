import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import RakStok from "@/components/asisten/RakStok";
import DialogBayar from "@/components/kasir/DialogBayar";
import FormProduk from "@/components/produk/FormProduk";
import RakWarung3D from "@/components/tampilan/RakWarung3D";
import type { Produk } from "@/lib/types";

const { pindah } = vi.hoisted(() => ({ pindah: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pindah, replace: pindah }),
}));

const contohProduk: Produk[] = [
  { id: "p1", katalog_id: "k1", nama: "Beras Premium", kategori: "Sembako", satuan: "kg", harga_jual: 15000, harga_beli_terakhir: 12000, stok: 0, stok_minimum: 5 },
  { id: "p2", katalog_id: "k2", nama: "Minyak Sawit", kategori: "Sembako", satuan: "liter", harga_jual: 18000, harga_beli_terakhir: 15000, stok: 2, stok_minimum: 6 },
  { id: "p3", katalog_id: "k3", nama: "Gula Halus", kategori: "Sembako", satuan: "kg", harga_jual: 17000, harga_beli_terakhir: 14000, stok: 12, stok_minimum: 4 },
];

const server = setupServer(
  http.get("*/api/produk", () => HttpResponse.json(contohProduk)),
  http.get("*/api/katalog", () => HttpResponse.json([{ id: "k1", nama: "Beras Premium", kategori: "Sembako", satuan: "kg", aktif: true }])),
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(() => vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", ""));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  vi.unstubAllEnvs();
  pindah.mockClear();
});
afterAll(() => server.close());

test("RakStok memakai data asli /api/produk dan mengisi perintah sesuai barang yang diklik", async () => {
  const pilihPerintah = vi.fn();
  const pengguna = userEvent.setup();
  render(<RakStok pilihPerintah={pilihPerintah} />);

  const tombolBeras = await screen.findByRole("button", { name: /Siapkan perintah restok Beras Premium/ });
  expect(screen.getByRole("button", { name: /Siapkan perintah restok Minyak Sawit/ })).toBeVisible();
  expect(screen.queryByRole("button", { name: /Gula Halus/ })).not.toBeInTheDocument();

  await pengguna.click(tombolBeras);
  expect(pilihPerintah).toHaveBeenCalledWith(expect.stringContaining("Beras Premium"));
});

test("RakStok menampilkan Semua stok aman jika tidak ada barang menipis", async () => {
  server.use(http.get("*/api/produk", () => HttpResponse.json([contohProduk[2]])));
  render(<RakStok />);
  expect(await screen.findByText("Semua stok aman")).toBeVisible();
});

test("FormProduk menolak harga jual Rp0 dan kosong pada mode tambah", async () => {
  const simpan = vi.fn().mockResolvedValue(undefined);
  const pengguna = userEvent.setup();
  render(<FormProduk mode="tambah" simpan={simpan} batal={vi.fn()} />);

  const pilihan = await screen.findByLabelText("Barang katalog");
  await pengguna.selectOptions(pilihan, "k1");

  const harga = screen.getByLabelText("Harga jual");
  expect(harga).toHaveValue(null);

  await pengguna.click(screen.getByRole("button", { name: "Simpan produk" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Harga jual wajib diisi");

  await pengguna.type(harga, "0");
  await pengguna.click(screen.getByRole("button", { name: "Simpan produk" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Harga jual harus lebih dari Rp0");
  expect(simpan).not.toHaveBeenCalled();
});

test("DialogBayar menyembunyikan nominal cepat yang lebih kecil dari total", () => {
  render(
    <DialogBayar
      keranjang={{
        items: [{ produk: contohProduk[1], jumlah: 4 }],
        total: 72000,
        peringatan: "",
      }}
      tutup={vi.fn()}
      selesai={vi.fn()}
    />,
  );
  const grup = screen.getByRole("group", { name: "Nominal cepat" });
  expect(within(grup).getByRole("button", { name: "Uang pas" })).toBeVisible();
  expect(within(grup).queryByRole("button", { name: "Rp50.000" })).not.toBeInTheDocument();
  expect(within(grup).getByRole("button", { name: "Rp100.000" })).toBeVisible();
});

test("RakWarung3D aman di jsdom dan menyediakan daftar sr-only dengan data stok asli", () => {
  render(<RakWarung3D produk={contohProduk} />);
  const daftar = screen.getByRole("list", { name: "Ringkasan stok pada rak warung 3D" });
  expect(daftar).toHaveTextContent("Beras Premium: tersisa 0 kg");
  expect(daftar).toHaveTextContent("Minyak Sawit: tersisa 2 liter");
  expect(daftar).toHaveTextContent("Gula Halus: tersisa 12 kg");
});
