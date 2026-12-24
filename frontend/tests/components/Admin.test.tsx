import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { NextRequest } from "next/server";
import { webcrypto } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import LoginPage from "@/app/login/page";
import DaftarPage from "@/app/daftar/page";
import DasborPage from "@/app/admin/page";
import ProdukPage from "@/app/admin/produk/page";
import { KonteksSesi } from "@/components/PembatasPeran";
import { proxy } from "@/proxy";
import { api } from "@/lib/api";
import type { KatalogBarang, Produk, RingkasanLaporan, Sesi, Wilayah } from "@/lib/types";
import akunDemo from "@/mock/akun.json";

const { pindah } = vi.hoisted(() => ({ pindah: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: pindah, refresh: vi.fn() }),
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
  stok_minimum: 4,
};

const sesiDemo: Sesi = {
  email: "pemilik@example.test", peran: "pemilik", warung_id: "warung-demo",
  nama_warung: "Warung Demo", penyalur_id: null, nama_penyalur: null, demo: true,
};

const server = setupServer(
  http.get("*/api/produk", () => HttpResponse.json([gula])),
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(() => vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", ""));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  pindah.mockClear();
});
afterAll(() => server.close());

test("login menampilkan 401 lalu berpindah ke dasbor setelah kredensial diterima", async () => {
  const email = "uji@example.test";
  server.use(http.post("*/api/auth/login", async ({ request }) => {
    const isi = await request.json() as { email: string; password: string };
    expect(isi.email).toBe(email);
    return isi.password === "contoh-lulus"
      ? HttpResponse.json({ ...sesiDemo, email })
      : HttpResponse.json({ error: "Email atau password salah" }, { status: 401 });
  }));
  const pengguna = userEvent.setup();
  render(<LoginPage />);

  await pengguna.type(screen.getByLabelText("Email"), email);
  const password = screen.getByLabelText("Password");
  await pengguna.type(password, "contoh-gagal");
  await pengguna.click(screen.getByRole("button", { name: "Masuk" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Email atau password salah");
  expect(pindah).not.toHaveBeenCalled();

  await pengguna.clear(password);
  await pengguna.type(password, "contoh-lulus");
  await pengguna.click(screen.getByRole("button", { name: "Masuk" }));
  await waitFor(() => expect(pindah).toHaveBeenCalledWith("/admin"));
});

test("mengarahkan pengunjung tanpa sesi dari produk ke login", () => {
  const permintaan = new NextRequest("http://localhost:3000/admin/produk");
  expect(proxy(permintaan).headers.get("location")).toBe("http://localhost:3000/login");
});

test("pendaftaran mengirim wilayah terpilih, menampilkan email duplikat, lalu membuka dasbor", async () => {
  const kiriman = vi.fn();
  server.use(
    http.get("*/api/wilayah", () => HttpResponse.json([{ id: "w1", nama: "Lembah Pinus" }])),
    http.post("*/api/auth/daftar", async ({ request }) => {
      kiriman(await request.json());
      return kiriman.mock.calls.length === 1
        ? HttpResponse.json({ error: "Konflik" }, { status: 409 })
        : HttpResponse.json({ ...sesiDemo, demo: false }, { status: 201 });
    }),
  );
  const pengguna = userEvent.setup();
  render(<DaftarPage />);
  expect(screen.getByText("Versi demo lomba. Jangan masukkan data asli.")).toBeVisible();
  await pengguna.selectOptions(await screen.findByLabelText("Wilayah"), "w1");
  await pengguna.type(screen.getByLabelText("Nama warung"), "Warung Uji");
  await pengguna.type(screen.getByLabelText("Alamat"), "Jalan Contoh");
  await pengguna.type(screen.getByLabelText("Email"), "uji@example.test");
  await pengguna.type(screen.getByLabelText("Password"), "contoh-aman");
  const daftar = screen.getByRole("button", { name: "Daftar warung" });
  await pengguna.click(daftar);
  expect(await screen.findByRole("alert")).toHaveTextContent("Email sudah terdaftar");
  expect(pindah).not.toHaveBeenCalled();
  expect(kiriman).toHaveBeenCalledExactlyOnceWith({
    nama_warung: "Warung Uji", wilayah_id: "w1", alamat: "Jalan Contoh",
    email: "uji@example.test", password: "contoh-aman",
  });
  await pengguna.click(daftar);
  await waitFor(() => expect(pindah).toHaveBeenCalledWith("/admin"));
});

test("menampilkan ringkasan hari ini, stok rendah, dan tautan persetujuan", async () => {
  server.use(http.get("*/api/dasbor", () => HttpResponse.json({
    omzet_hari_ini: 1850000, jumlah_transaksi_hari_ini: 12, stok_menipis: [gula], aksi_menunggu: 3,
  })));
  render(<DasborPage />);

  expect(await screen.findByText("Rp1.850.000")).toBeVisible();
  expect(screen.getByText("12", { exact: true })).toBeVisible();
  expect(screen.getByText("Gula Pasir")).toBeVisible();
  const persetujuan = screen.getByRole("link", { name: /Menunggu persetujuan/ });
  expect(persetujuan).toHaveAttribute("href", "/admin/asisten");
  expect(within(persetujuan).getByText("3", { exact: true })).toBeVisible();
});

test("menolak jumlah nol sebelum request dan memakai stok hasil server", async () => {
  const terima = vi.fn();
  server.use(http.post("*/api/produk/gula/terima", async ({ request }) => {
    terima(await request.json());
    return HttpResponse.json({ ...gula, stok: 7 });
  }));
  const pengguna = userEvent.setup();
  render(<ProdukPage />);

  await pengguna.click(await screen.findByRole("button", { name: "Barang diterima untuk Gula Pasir" }));
  expect(screen.queryByRole("button", { name: "Reset data demo" })).not.toBeInTheDocument();
  const dialog = within(screen.getByRole("dialog", { name: "Barang diterima" }));
  const jumlah = dialog.getByLabelText("Jumlah");
  await pengguna.type(jumlah, "0");
  await pengguna.click(dialog.getByRole("button", { name: "Simpan stok" }));
  expect(await dialog.findByRole("alert")).toHaveTextContent("Jumlah harus berupa bilangan bulat lebih dari 0");
  expect(terima).not.toHaveBeenCalled();

  await pengguna.clear(jumlah);
  await pengguna.type(jumlah, "5");
  await pengguna.click(dialog.getByRole("button", { name: "Simpan stok" }));
  expect(await screen.findByText("7 kg", { exact: true })).toBeVisible();
  expect(terima).toHaveBeenCalledExactlyOnceWith({ jumlah: 5 });
});

test("reset demo baru dikirim setelah dikonfirmasi dan memuat ulang produk", async () => {
  let stok = 9;
  const reset = vi.fn();
  server.use(
    http.get("*/api/produk", () => HttpResponse.json([{ ...gula, stok }])),
    http.post("*/api/demo/reset", () => {
      reset();
      stok = 2;
      return HttpResponse.json({ ok: true });
    }),
  );
  const pengguna = userEvent.setup();
  render(<KonteksSesi.Provider value={sesiDemo}><ProdukPage /></KonteksSesi.Provider>);
  expect(await screen.findByText("9 kg", { exact: true })).toBeVisible();

  const buka = screen.getByRole("button", { name: "Reset data demo" });
  await pengguna.click(buka);
  const dialog = within(screen.getByRole("dialog", { name: "Reset data demo" }));
  await pengguna.click(dialog.getByRole("button", { name: "Batal" }));
  expect(reset).not.toHaveBeenCalled();

  await pengguna.click(buka);
  const konfirmasi = within(screen.getByRole("dialog", { name: "Reset data demo" }));
  await pengguna.click(konfirmasi.getByRole("button", { name: "Ya, reset data demo" }));
  expect(await screen.findByText("2 kg", { exact: true })).toBeVisible();
  expect(reset).toHaveBeenCalledTimes(1);
});

test("mode mock menyatukan transaksi kasir, stok, dasbor, reset, dan sesi pemilik", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "1");
  const kirim = { method: "POST", headers: { "Content-Type": "application/json" } };
  await expect(api("/api/dasbor")).rejects.toMatchObject({ status: 401 });
  await api("/api/auth/login", { ...kirim, body: JSON.stringify(akunDemo) });

  const [barang] = await api<Produk[]>("/api/produk");
  const struk = await api<{ nomor_struk: string }>("/api/transaksi", {
    ...kirim,
    body: JSON.stringify({
      items: [{ produk_id: barang.id, jumlah: 1 }],
      metode: "non_tunai",
      uang_diterima: barang.harga_jual,
    }),
  });
  await expect(api("/api/dasbor")).resolves.toMatchObject({
    jumlah_transaksi_hari_ini: 1,
    omzet_hari_ini: barang.harga_jual,
  });
  await expect(api(`/api/produk/${barang.id}/terima`, { ...kirim, body: JSON.stringify({ jumlah: 3 }) }))
    .resolves.toMatchObject({ stok: barang.stok + 2 });

  await api("/api/demo/reset", kirim);
  await expect(api("/api/dasbor")).resolves.toMatchObject({ jumlah_transaksi_hari_ini: 0, omzet_hari_ini: 0 });
  await expect(api(`/api/struk/${struk.nomor_struk}`)).rejects.toMatchObject({ status: 404 });
  await api("/api/auth/logout", kirim);
  await expect(api("/api/dasbor")).rejects.toMatchObject({ status: 401 });
});

test("mock mengisolasi produk dan laporan antarwarung serta menyimpan struk setelah produk dihapus", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "1");
  vi.stubGlobal("crypto", webcrypto);
  const json = (body: object, method = "POST") => ({
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const [wilayah] = await api<Wilayah[]>("/api/wilayah");
  const form = {
    nama_warung: "Warung Uji", wilayah_id: wilayah.id, alamat: "Jalan Contoh",
    email: "warung-uji@example.test", password: "demo-contoh",
  };
  const sesi = await api<Sesi>("/api/auth/daftar", json(form));
  expect(sesi).toMatchObject({ peran: "pemilik", nama_warung: form.nama_warung, demo: false });
  await expect(api("/api/auth/daftar", json(form))).rejects.toMatchObject({ status: 409 });
  await expect(api("/api/produk")).resolves.toEqual([]);
  await expect(api("/api/demo/reset", { method: "POST" })).rejects.toMatchObject({ status: 403 });

  const [barang] = await api<KatalogBarang[]>("/api/katalog");
  const harga = { harga_jual: 12000, harga_beli_terakhir: 9000, stok_minimum: 2 };
  const produk = await api<Produk>("/api/produk", json({ katalog_id: barang.id, ...harga, stok: 4 }));
  await expect(api(`/api/produk/${produk.id}`, json({ ...harga, harga_jual: 15000 }, "PUT")))
    .resolves.toMatchObject({ harga_jual: 15000, stok: 4, katalog_id: barang.id });
  const struk = await api<{ nomor_struk: string }>("/api/transaksi", json({
    items: [{ produk_id: produk.id, jumlah: 1 }], metode: "non_tunai", uang_diterima: 15000,
  }));
  await api(`/api/produk/${produk.id}`, { method: "DELETE" });
  await expect(api("/api/produk")).resolves.toEqual([]);
  await api("/api/auth/logout", { method: "POST" });
  await expect(api(`/api/struk/${struk.nomor_struk}`)).resolves.toMatchObject({
    nama_warung: form.nama_warung, total: 15000,
  });
  await api("/api/auth/login", json(akunDemo));
  const [laporan] = await api<RingkasanLaporan[]>("/api/laporan");
  expect(laporan).not.toHaveProperty("isi");
  await expect(api(`/api/laporan/${laporan.id}`)).resolves.toMatchObject({ isi: expect.stringContaining("Ringkasan penjualan") });
  expect(await api<Produk[]>("/api/produk")).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: produk.id })]));
  await expect(api("/api/dasbor")).resolves.toMatchObject({ jumlah_transaksi_hari_ini: 0 });
  await expect(api("/api/auth/login", json(form))).resolves.toMatchObject({ warung_id: sesi.warung_id });
  await expect(api("/api/laporan")).resolves.toEqual([]);
  await expect(api(`/api/laporan/${laporan.id}`)).rejects.toMatchObject({ status: 404 });
  await expect(api("/api/dasbor")).resolves.toMatchObject({ jumlah_transaksi_hari_ini: 1, omzet_hari_ini: 15000 });
  await api("/api/auth/logout", { method: "POST" });
});
