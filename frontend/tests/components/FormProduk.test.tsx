import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import FormProduk from "@/components/produk/FormProduk";

const gula = { id: "gula", nama: "Gula Pasir", kategori: "Sembako", satuan: "kg", aktif: true };
const server = setupServer(http.get("*/api/katalog", () => HttpResponse.json([gula])));
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => { cleanup(); vi.unstubAllEnvs(); });
afterAll(() => server.close());

test("form tambah menolak barang kosong dan harga negatif sebelum menyimpan", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "");
  const simpan = vi.fn().mockResolvedValue(undefined);
  const pengguna = userEvent.setup();
  render(<FormProduk mode="tambah" simpan={simpan} batal={vi.fn()} />);
  const pilihan = await screen.findByLabelText("Barang katalog");
  await pengguna.click(screen.getByRole("button", { name: "Simpan produk" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Pilih barang dari katalog");
  await pengguna.type(screen.getByLabelText("Cari katalog"), "gula");
  await pengguna.selectOptions(pilihan, gula.id);
  const harga = screen.getByLabelText("Harga jual");
  await pengguna.type(harga, "-1");
  await pengguna.click(screen.getByRole("button", { name: "Simpan produk" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Harga dan stok harus berupa bilangan bulat minimal 0");
  expect(simpan).not.toHaveBeenCalled();
  await pengguna.clear(harga);
  await pengguna.type(harga, "18000");
  await pengguna.click(screen.getByRole("button", { name: "Simpan produk" }));
  expect(simpan).toHaveBeenCalledExactlyOnceWith({
    katalog_id: "gula", harga_jual: 18000, harga_beli_terakhir: 0, stok: 0, stok_minimum: 0,
  });
});

test("form ubah hanya dapat mengubah harga dan batas minimum", async () => {
  const simpan = vi.fn().mockResolvedValue(undefined);
  render(<FormProduk mode="ubah" produk={{
    id: "produk-gula", katalog_id: gula.id, nama: gula.nama, kategori: gula.kategori, satuan: gula.satuan,
    harga_jual: 18000, harga_beli_terakhir: 15000, stok: 12, stok_minimum: 3,
  }} simpan={simpan} batal={vi.fn()} />);
  expect(screen.queryByLabelText("Barang katalog")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Stok awal")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Simpan produk" }));
  expect(simpan).toHaveBeenCalledExactlyOnceWith({ harga_jual: 18000, harga_beli_terakhir: 15000, stok_minimum: 3 });
});
