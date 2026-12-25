import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import ProdukPage from "@/app/admin/produk/page";
import AgenWarungPage from "@/app/admin/agen/page";

const server = setupServer(
 http.get("*/api/produk", () => HttpResponse.json([
  { id: "gula", nama: "Gula Pasir", kategori: "Sembako", stok: 2, stok_minimum: 1, harga_jual: 18000, satuan: "kg" },
  { id: "susu", nama: "Susu UHT", kategori: "Minuman", stok: 3, stok_minimum: 1, harga_jual: 6500, satuan: "kotak" },
 ])),
 http.get("*/api/katalog", () => HttpResponse.json([{ id: "gula", nama: "Gula Pasir", kategori: "Sembako", satuan: "kg", aktif: true }])),
 http.get("*/api/penyalur", () => HttpResponse.json([])),
 http.post("*/api/penyalur/banding", () => HttpResponse.json([
  { penyalur_id: "agen-a", nama_penyalur: "Agen Lengkap", ongkir: 5000, subtotal: 20000, total: 25000, tidak_tersedia: [],
    items: [{ katalog_id: "gula", nama: "Gula Pasir", satuan: "kg", jumlah_pesan: 1, harga: 20000, minimal_order: 1 }] },
  { penyalur_id: "agen-b", nama_penyalur: "Agen Kosong", ongkir: 0, subtotal: 0, total: 0, tidak_tersedia: ["gula"], items: [] },
 ])),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => { cleanup(); server.resetHandlers(); vi.unstubAllEnvs(); });
afterAll(() => server.close());

test("produk dapat disaring dengan nama dan kategori tanpa mengubah data", async () => {
 vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "");
 const pengguna = userEvent.setup(); render(<ProdukPage />);
 await screen.findByText("Gula Pasir");
 await pengguna.selectOptions(screen.getByRole("combobox", { name: "Kategori produk" }), "Minuman");
 expect(screen.queryByText("Gula Pasir")).not.toBeInTheDocument();
 expect(screen.getByText("Susu UHT")).toBeVisible();
 await pengguna.type(screen.getByRole("searchbox", { name: "Cari produk" }), "gula");
 expect(screen.getByText("Produk tidak ditemukan")).toBeVisible();
});

test("penawaran lengkap pertama ditandai tanpa mengurutkan ulang hasil server", async () => {
 vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "");
 const pengguna = userEvent.setup(); render(<AgenWarungPage />);
 await pengguna.selectOptions(await screen.findByRole("combobox", { name: "Barang katalog" }), "gula");
 await pengguna.click(screen.getByRole("button", { name: "Bandingkan" }));
 expect(await screen.findByText("Termurah dan lengkap")).toBeVisible();
 const agen = screen.getByText("Termurah dan lengkap").closest("li");
 expect(agen).toHaveTextContent("Agen Lengkap");
 expect(agen).toHaveTextContent("Rp25.000");
 expect(screen.getByText("Agen Kosong").closest("li")).not.toHaveTextContent("Termurah dan lengkap");
});
