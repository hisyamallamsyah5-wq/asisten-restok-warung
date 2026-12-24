import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { api } from "@/lib/api";
import type { Produk } from "@/lib/types";
import akun from "@/mock/akun.json";
import akunKasir from "@/mock/akun-kasir.json";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
afterAll(() => server.close());

test("mengirim cookie sesi dan mengembalikan respons JSON", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "");
  const panggilFetch = vi.spyOn(globalThis, "fetch");
  server.use(http.get("*/api/produk", () => HttpResponse.json([])));

  await expect(api<Produk[]>("/api/produk")).resolves.toEqual([]);
  expect(panggilFetch).toHaveBeenCalledWith("/api/produk", { credentials: "include" });
});

test("meneruskan pesan error dari API", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "");
  server.use(http.post("*/api/transaksi", () =>
    HttpResponse.json({ error: "Stok tidak cukup: Telur" }, { status: 409 }),
  ));

  await expect(api("/api/transaksi", { method: "POST" }))
    .rejects.toThrow("Stok tidak cukup: Telur");
});

test("401 di halaman kasir mengarahkan ke login", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "");
  const keLogin = vi.fn();
  vi.stubGlobal("window", { location: { pathname: "/kasir", href: location.href, replace: keLogin } });
  server.use(http.get("*/api/produk", () =>
    HttpResponse.json({ error: "Silakan masuk dulu" }, { status: 401 }),
  ));

  await expect(api("/api/produk")).rejects.toMatchObject({ status: 401, message: "Silakan masuk dulu" });
  expect(keLogin).toHaveBeenCalledExactlyOnceWith("/login");
});

test("membaca produk sintetis dari mock tanpa menghubungi backend", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "1");

  await api("/api/auth/login", { method: "POST", body: JSON.stringify(akun) });
  const produk = await api<Produk[]>("/api/produk");
  expect(produk.length).toBeGreaterThan(0);
  expect(produk[0]).toMatchObject({
    id: expect.any(String),
    nama: expect.any(String),
    kategori: expect.any(String),
    satuan: expect.any(String),
    harga_jual: expect.any(Number),
    harga_beli_terakhir: expect.any(Number),
    stok: expect.any(Number),
    stok_minimum: expect.any(Number),
  });
  await api("/api/auth/logout", { method: "POST" });
});

test("mock login dan auth/saya mengembalikan bentuk sesi yang sama", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "1");
  await expect(api("/api/auth/saya")).rejects.toMatchObject({ status: 401 });
  const sesi = await api("/api/auth/login", { method: "POST", body: JSON.stringify(akun) });
  expect(sesi).toEqual({
    email: akun.email, peran: "pemilik", warung_id: expect.any(String),
    nama_warung: "Warung Restok", penyalur_id: null, nama_penyalur: null, demo: true,
  });
  await expect(api("/api/auth/saya")).resolves.toEqual(sesi);
  await api("/api/auth/logout", { method: "POST" });
  await expect(api("/api/auth/saya")).rejects.toMatchObject({ status: 401 });
});

test("struk baru bernomor sesuai WIB dan tetap dapat dibuka setelah keluar", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "1");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-23T17:30:00Z"));
  const pembayaran = { items: [{ produk_id: "00000000-0000-4000-8000-000000000001", jumlah: 1 }], metode: "non_tunai", uang_diterima: 18000 };
  const kirim = { method: "POST", body: JSON.stringify(pembayaran) };
  await expect(api("/api/produk")).rejects.toMatchObject({ status: 401 });
  await expect(api("/api/transaksi", kirim)).rejects.toMatchObject({ status: 401 });
  await expect(api("/api/auth/login", { method: "POST", body: JSON.stringify(akunKasir) }))
    .resolves.toMatchObject({ peran: "kasir", nama_warung: "Warung Restok" });
  await expect(api("/api/auth/saya")).resolves.toMatchObject({ peran: "kasir" });
  expect((await api<Produk[]>("/api/produk"))[0].harga_beli_terakhir).toBeNull();
  await expect(api("/api/dasbor")).rejects.toMatchObject({ status: 403 });

  const awal = await api<{ nomor_struk: string }>("/api/transaksi", kirim);
  const kedua = await api<{ nomor_struk: string }>("/api/transaksi", kirim);
  expect(awal.nomor_struk).toMatch(/^TRX-20261224-0001-[A-Z0-9]{6}$/);
  expect(kedua.nomor_struk).toMatch(/^TRX-20261224-0002-[A-Z0-9]{6}$/);
  await api("/api/auth/logout", { method: "POST" });
  await expect(api(`/api/struk/${awal.nomor_struk}`)).resolves.toMatchObject({ nama_warung: "Warung Restok", total: 18000 });
});
