import { webcrypto } from "node:crypto";
import { afterEach, expect, test, vi } from "vitest";
import { api } from "@/lib/api";
import type { KatalogBarang, Penawaran, PenyalurRingkas, PenyalurSaya, Sesi, Wilayah } from "@/lib/types";
import pengelola from "@/mock/akun-pengelola.json";
import pemilik from "@/mock/akun.json";

afterEach(() => {
  localStorage.clear();
  document.cookie = "sesi=; Path=/; Max-Age=0";
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("pendaftaran Agen, verifikasi, dan perbandingan harga mengikuti akses tiap peran", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "1");
  vi.stubGlobal("crypto", webcrypto);
  const kirim = (body: object, method = "POST") => ({
    method, body: JSON.stringify(body), headers: { "Content-Type": "application/json" },
  });
  const akun = {
    nama: "Agen Uji", telepon: "080000000001", nib: "0000000000099",
    alamat: "Jalan Contoh", email: "agen-uji@example.test", password: "demo-contoh",
  };
  const sesi = await api<Sesi>("/api/auth/daftar-agen", kirim(akun));
  expect(sesi.peran).toBe("penyalur");
  const profil = await api<PenyalurSaya>("/api/penyalur/saya");
  expect(profil.status).toBe("menunggu");
  const [bogor] = await api<Wilayah[]>("/api/wilayah");
  const [barang] = await api<KatalogBarang[]>("/api/katalog");
  await api("/api/penyalur/saya/wilayah", kirim({ wilayah: [{ wilayah_id: bogor.id, ongkir: 10000 }] }, "PUT"));
  await api(`/api/penyalur/saya/harga/${barang.id}`, kirim({ harga: 8000, minimal_order: 4 }, "PUT"));
  await expect(api("/api/pengelola/penyalur")).rejects.toMatchObject({ status: 403 });

  await api("/api/auth/login", kirim(pemilik));
  expect(await api<PenyalurRingkas[]>("/api/penyalur")).not.toContainEqual(expect.objectContaining({ id: profil.id }));

  await api("/api/auth/login", kirim(pengelola));
  await expect(api("/api/laporan")).rejects.toMatchObject({ status: 403 });
  const verifikasi = `/api/pengelola/penyalur/${profil.id}/verifikasi` as const;
  await expect(api(verifikasi, kirim({ disetujui: false }))).rejects.toMatchObject({ status: 400 });
  await expect(api(verifikasi, kirim({ disetujui: true }))).resolves.toMatchObject({ status: "terverifikasi" });

  await api("/api/auth/login", kirim(pemilik));
  const banding = await api<Penawaran[]>("/api/penyalur/banding", kirim({ barang: [{ katalog_id: barang.id, jumlah: 1 }] }));
  expect(banding).toContainEqual(expect.objectContaining({
    penyalur_id: profil.id, total: 42000,
    items: [expect.objectContaining({ jumlah_pesan: 4, minimal_order: 4 })],
  }));

  await api("/api/auth/login", kirim({ email: akun.email, password: akun.password }));
  const isi = { nama: akun.nama, telepon: akun.telepon, nib: akun.nib, alamat: akun.alamat, email: akun.email };
  await expect(api("/api/penyalur/saya", kirim({ ...isi, nama: "Agen Uji Baru" }, "PUT")))
    .resolves.toMatchObject({ status: "menunggu", nama: "Agen Uji Baru" });
  await api(`/api/penyalur/saya/harga/${barang.id}`, { method: "DELETE" });
  await expect(api("/api/penyalur/saya/harga")).resolves.toEqual([]);
  await api("/api/auth/login", kirim(pemilik));
  expect(await api<PenyalurRingkas[]>("/api/penyalur")).not.toContainEqual(expect.objectContaining({ id: profil.id }));
});
