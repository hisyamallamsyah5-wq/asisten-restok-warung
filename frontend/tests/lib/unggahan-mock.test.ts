import { afterEach, expect, test, vi } from "vitest";
import { Workbook } from "exceljs";
import { api, apiBerkas } from "@/lib/api";
import type { HargaPenyalur, Unggahan } from "@/lib/types";
import agen from "@/mock/akun-agen.json";

afterEach(() => {
  localStorage.clear();
  document.cookie = "sesi=; Path=/; Max-Age=0";
  vi.unstubAllEnvs();
});

test("template Excel, pratinjau dan simpan memakai harga asli dan menjaga barang lain", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "1");
  await api("/api/auth/login", { method: "POST", body: JSON.stringify(agen) });
  const dasar = "/api/penyalur/saya";
  const awal = await api<HargaPenyalur[]>(`${dasar}/harga`);
  const template = await apiBerkas(`${dasar}/template`);
  const buku = new Workbook();
  await buku.xlsx.load(await template.arrayBuffer());
  expect(buku.worksheets[1].name).toBe("Katalog");
  buku.worksheets[0].addRow(["Gula Pasir", "kg", 18000, 2]);
  buku.worksheets[0].addRow(["Gula Pasir", "liter", 18000, 2]);
  const body = new FormData();
  body.set("berkas", new File([await buku.xlsx.writeBuffer()], "harga.xlsx"));
  const data = await api<Unggahan>(`${dasar}/unggahan`, { method: "POST", body });
  expect(data.baris.map((item) => item.status)).toEqual(["cocok", "salah"]);
  expect(await api(`${dasar}/harga`)).toEqual(awal);
  const url = `${dasar}/unggahan/${data.id}/simpan` as const;
  const kirim = { method: "POST", body: JSON.stringify({ baris: [{ nomor: 2, katalog_id: awal[0].katalog_id, harga: 1 }] }) };
  await expect(api(url, kirim)).resolves.toEqual({ tersimpan: 1 });
  await expect(api(url, kirim)).rejects.toMatchObject({ status: 409 });
  const akhir = await api<HargaPenyalur[]>(`${dasar}/harga`);
  expect(akhir).toContainEqual(expect.objectContaining({ katalog_id: awal[0].katalog_id, harga: 18000, minimal_order: 2 }));
  expect(akhir).toContainEqual(awal[1]);
});
