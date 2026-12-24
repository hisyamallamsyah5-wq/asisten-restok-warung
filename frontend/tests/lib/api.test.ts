import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { api } from "@/lib/api";
import type { Produk } from "@/lib/types";
import akun from "@/mock/akun.json";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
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
