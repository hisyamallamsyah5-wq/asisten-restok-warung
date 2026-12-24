import { webcrypto } from "node:crypto";
import { afterEach, expect, test, vi } from "vitest";
import { api } from "@/lib/api";
import pemilik from "@/mock/akun.json";
import type { Pengguna, Sesi, Wilayah } from "@/lib/types";

afterEach(() => {
  localStorage.clear();
  document.cookie = "sesi=; Path=/; Max-Age=0";
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("kasir baru masuk ke warung pembuatnya dan tidak bisa mengelola akun", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "1");
  vi.stubGlobal("crypto", webcrypto);
  const post = (isi: object) => ({ method: "POST", body: JSON.stringify(isi) });
  const [wilayah] = await api<Wilayah[]>("/api/wilayah");
  const sesi = await api<Sesi>("/api/auth/daftar", post({
    nama_warung: "Warung Uji", alamat: "Jalan Contoh", wilayah_id: wilayah.id,
    email: "uji@example.test", password: "contoh-uji",
  }));
  const akun = { email: "kasir@example.test", password: "contoh-kasir" };
  const kasir = await api<Pengguna>("/api/pengguna", post(akun));
  expect(kasir).toEqual({ email: akun.email, id: expect.any(String), peran: "kasir" });
  await expect(api("/api/pengguna", post(akun))).rejects.toMatchObject({ status: 409 });
  await api("/api/auth/login", post(pemilik));
  expect(await api("/api/pengguna")).not.toContainEqual(kasir);
  await expect(api("/api/auth/login", post(akun))).resolves.toMatchObject({ peran: "kasir", warung_id: sesi.warung_id });
  await expect(api("/api/pengguna")).rejects.toMatchObject({ status: 403 });
  await expect(api("/api/produk")).resolves.toEqual([]);
});
