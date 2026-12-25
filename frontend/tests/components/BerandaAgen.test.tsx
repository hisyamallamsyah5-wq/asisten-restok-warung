import { cleanup, render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import NavigasiPeran from "@/components/admin/NavigasiPeran";
import BerandaAgen from "@/components/penyalur/BerandaAgen";
import type { HargaPenyalur, KatalogBarang, PenyalurSaya, Wilayah, WilayahLayanan } from "@/lib/types";

vi.mock("next/navigation", () => ({
  usePathname: () => "/agen",
}));

const profilTerverifikasi: PenyalurSaya = {
  id: "agen-1",
  nama: "Agen Maju",
  telepon: "081234567890",
  email: "agen@example.test",
  nib: "1234567890123",
  alamat: "Jl. Pasar Baru 1",
  status: "terverifikasi",
  alasan_tolak: null,
  aktif: true,
  dibuat_pada: "2026-12-01T00:00:00Z",
};

const layanan: WilayahLayanan[] = [
  { wilayah_id: "w1", ongkir: 15000 },
  { wilayah_id: "w2", ongkir: 20000 },
];

const harga: HargaPenyalur[] = [
  { katalog_id: "k1", nama: "Beras Medium", satuan: "kg", harga: 13000, minimal_order: 5, diperbarui_pada: "2026-12-01T00:00:00Z" },
  { katalog_id: "k2", nama: "Gula Pasir", satuan: "kg", harga: 16500, minimal_order: 2, diperbarui_pada: "2026-12-23T00:00:00Z" },
];

const katalog: KatalogBarang[] = [
  { id: "k1", nama: "Beras Medium", kategori: "Sembako", satuan: "kg", aktif: true },
  { id: "k2", nama: "Gula Pasir", kategori: "Sembako", satuan: "kg", aktif: true },
  { id: "k3", nama: "Minyak Goreng", kategori: "Sembako", satuan: "liter", aktif: true },
];

const wilayah: Wilayah[] = [
  { id: "w1", nama: "Bogor Barat" },
  { id: "w2", nama: "Bogor Tengah" },
];

const server = setupServer(
  http.get("*/api/penyalur/saya", () => HttpResponse.json(profilTerverifikasi)),
  http.get("*/api/penyalur/saya/wilayah", () => HttpResponse.json(layanan)),
  http.get("*/api/penyalur/saya/harga", () => HttpResponse.json(harga)),
  http.get("*/api/katalog", () => HttpResponse.json(katalog)),
  http.get("*/api/wilayah", () => HttpResponse.json(wilayah)),
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(() => vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", ""));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

test("navigasi Agen menampilkan tab Beranda pertama lalu Profil dan Harga barang", () => {
  render(<NavigasiPeran peran="penyalur" />);
  const links = screen.getAllByRole("link");
  expect(links.map((el) => [el.textContent, el.getAttribute("href")])).toEqual([
    ["Beranda", "/agen"],
    ["Profil", "/agen/profil"],
    ["Harga barang", "/agen/harga"],
  ]);
  expect(links[0]).toHaveAttribute("aria-current", "page");
});

test("Beranda Agen menampilkan status verifikasi, jumlah harga, wilayah, langkah lengkap, dan harga lama", async () => {
  const sekarang = Date.parse("2026-12-25T00:00:00Z");
  render(<BerandaAgen sekarangMs={sekarang} />);

  expect(await screen.findByText("Semua penyiapan dasar sudah lengkap.")).toBeVisible();
  expect(screen.getAllByText("Terverifikasi").length).toBeGreaterThan(0);
  expect(screen.getByText("Dari 3 barang katalog aktif")).toBeVisible();
  expect(screen.getByText(/Ongkir mulai Rp15\.000/)).toBeVisible();

  // Beras Medium (24 hari lalu) masuk daftar harga lama; Gula Pasir (2 hari lalu) tidak
  expect(screen.getByText("Beras Medium")).toBeVisible();
  expect(screen.getByText("24 hari lalu")).toBeVisible();
  expect(screen.queryByText("Gula Pasir")).not.toBeInTheDocument();
});

test("Beranda Agen menandai langkah belum lengkap dan menampilkan alasan penolakan", async () => {
  server.use(
    http.get("*/api/penyalur/saya", () => HttpResponse.json({
      ...profilTerverifikasi,
      status: "ditolak",
      alasan_tolak: "NIB tidak terbaca",
    })),
    http.get("*/api/penyalur/saya/wilayah", () => HttpResponse.json([])),
    http.get("*/api/penyalur/saya/harga", () => HttpResponse.json([])),
  );

  render(<BerandaAgen sekarangMs={Date.parse("2026-12-25T00:00:00Z")} />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Alasan penolakan: NIB tidak terbaca");
  expect(screen.getByText("3 dari 3 langkah perlu diselesaikan.")).toBeVisible();
  expect(screen.getByRole("link", { name: "Perbaiki profil" })).toHaveAttribute("href", "/agen/profil");
  expect(screen.getByRole("link", { name: "Atur wilayah" })).toHaveAttribute("href", "/agen/profil");
  expect(screen.getByRole("link", { name: "Isi harga" })).toHaveAttribute("href", "/agen/harga");
});
