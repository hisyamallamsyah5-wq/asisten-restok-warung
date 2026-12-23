import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { api } from "@/lib/api";
import type { Produk } from "@/lib/types";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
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
