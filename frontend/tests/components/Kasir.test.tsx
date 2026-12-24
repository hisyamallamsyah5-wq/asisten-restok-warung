import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import KasirPage from "@/app/kasir/page";
import StrukPage from "@/app/struk/[nomor]/page";
import { config } from "@/proxy";
import type { Produk, Sesi, StrukLengkap } from "@/lib/types";

const { pindah } = vi.hoisted(() => ({ pindah: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: pindah }),
  useParams: () => ({ nomor: "TRX-20261224-0001-K7Q2MX" }),
}));

const gula: Produk = {
  id: "gula",
  katalog_id: "katalog-gula",
  nama: "Gula Pasir",
  kategori: "Sembako",
  satuan: "kg",
  harga_jual: 18000,
  harga_beli_terakhir: 15000,
  stok: 2,
  stok_minimum: 1,
};
const struk: StrukLengkap = {
  nama_warung: "Warung Melati",
  nomor_struk: "TRX-20261224-0001-K7Q2MX",
  dibuat_pada: "2026-12-24T10:00:00Z",
  metode: "tunai",
  total: 18000,
  uang_diterima: 50000,
  kembalian: 32000,
  items: [{ nama: "Gula Pasir", jumlah: 1, harga_jual: 18000, subtotal: 18000 }],
};
const sesi: Sesi = {
  email: "pemilik@warung.example", peran: "pemilik", warung_id: "warung-melati",
  nama_warung: "Warung Melati", penyalur_id: null, nama_penyalur: null, demo: true,
};
const server = setupServer(
  http.get("*/api/auth/saya", () => HttpResponse.json(sesi)),
  http.get("*/api/produk", () => HttpResponse.json([gula])),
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

test("mencari barang, menghitung kembalian, lalu membuka struk", async () => {
  server.use(http.post("*/api/transaksi", async ({ request }) => {
    expect(await request.json()).toEqual({
      items: [{ produk_id: "gula", jumlah: 1 }],
      metode: "tunai",
      uang_diterima: 50000,
    });
    return HttpResponse.json({ nomor_struk: struk.nomor_struk, total: 18000, kembalian: 32000 });
  }));
  const pengguna = userEvent.setup();
  render(<KasirPage />);

  const cari = await screen.findByRole("searchbox", { name: "Cari barang" });
  await pengguna.type(cari, "beras");
  expect(await screen.findByText("Barang tidak ditemukan")).toBeVisible();
  await pengguna.clear(cari);
  await pengguna.type(cari, "gula");
  await pengguna.click(await screen.findByRole("button", { name: "Tambah Gula Pasir ke keranjang" }));
  await pengguna.click(screen.getByRole("button", { name: "Bayar" }));

  const dialog = within(screen.getByRole("dialog", { name: "Pembayaran" }));
  await pengguna.click(dialog.getByRole("button", { name: "Rp50.000" }));
  expect(dialog.getByText("Rp32.000")).toBeVisible();
  await pengguna.click(dialog.getByRole("button", { name: "Simpan transaksi" }));
  await vi.waitFor(() => expect(pindah).toHaveBeenCalledWith(`/struk/${struk.nomor_struk}`));
});

test("menampilkan konflik stok dan menyimpan isi keranjang saat pembayaran gagal", async () => {
  server.use(http.post("*/api/transaksi", async ({ request }) => {
    expect(await request.json()).toEqual({
      items: [{ produk_id: "gula", jumlah: 1 }],
      metode: "non_tunai",
      uang_diterima: 18000,
    });
    return HttpResponse.json({ error: "Stok tidak cukup: Gula Pasir" }, { status: 409 });
  }));
  const pengguna = userEvent.setup();
  render(<KasirPage />);

  await pengguna.click(await screen.findByRole("button", { name: "Tambah Gula Pasir ke keranjang" }));
  await pengguna.click(screen.getByRole("button", { name: "Bayar" }));
  const dialog = within(screen.getByRole("dialog", { name: "Pembayaran" }));
  await pengguna.click(dialog.getByRole("radio", { name: "Non-tunai" }));
  await pengguna.click(dialog.getByRole("button", { name: "Simpan transaksi" }));
  expect(await dialog.findByRole("alert")).toHaveTextContent("Stok tidak cukup: Gula Pasir");
  await pengguna.click(dialog.getByRole("button", { name: "Kembali" }));
  expect(within(screen.getByRole("region", { name: "Keranjang" })).getByText("Gula Pasir")).toBeVisible();
  expect(pindah).not.toHaveBeenCalled();
});

test("menampilkan struk publik dengan tautan WhatsApp dan transaksi baru", async () => {
  server.use(http.get(`*/api/struk/${struk.nomor_struk}`, () => HttpResponse.json(struk)));
  render(<StrukPage />);

  expect(await screen.findByText("24 Des 2026, 17.00")).toBeVisible();
  expect(screen.getByText(struk.nama_warung)).toBeVisible();
  expect(screen.getByText(struk.nomor_struk)).toBeVisible();
  expect(screen.getByText("Rp32.000")).toBeVisible();
  expect(screen.getByRole("link", { name: "Kirim via WhatsApp" })).toHaveAttribute(
    "href", "https://wa.me/?text=" + encodeURIComponent(
      `Struk belanja Anda: ${window.location.origin}/struk/${struk.nomor_struk}`,
    ),
  );
  expect(screen.getByRole("link", { name: "Transaksi baru" })).toHaveAttribute("href", "/kasir");
});

test("memberi pesan khusus untuk nomor struk yang tidak ditemukan", async () => {
  server.use(http.get(`*/api/struk/${struk.nomor_struk}`, () =>
    HttpResponse.json({ error: "Nomor tidak ada" }, { status: 404 }),
  ));
  render(<StrukPage />);

  expect(await screen.findByText("Struk tidak ditemukan")).toBeVisible();
});

test("proxy melindungi kasir dan membiarkan URL struk publik", () => {
  expect(unstable_doesMiddlewareMatch({ config, nextConfig: {}, url: "/kasir" })).toBe(true);
  expect(unstable_doesMiddlewareMatch({ config, nextConfig: {}, url: `/struk/${struk.nomor_struk}` })).toBe(false);
});

test("kasir membaca nama warung dan menampilkan dasbor hanya untuk pemilik", async () => {
  const pemilik = render(<KasirPage />);
  expect(await screen.findByText(sesi.nama_warung!)).toBeVisible();
  expect(screen.getByRole("link", { name: "Dasbor pemilik" })).toHaveAttribute("href", "/admin");
  pemilik.unmount();

  server.use(http.get("*/api/auth/saya", () => HttpResponse.json({ ...sesi, peran: "kasir" })));
  render(<KasirPage />);
  expect(await screen.findByText(sesi.nama_warung!)).toBeVisible();
  expect(screen.queryByRole("link", { name: "Dasbor pemilik" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Keluar" })).toBeVisible();
});
