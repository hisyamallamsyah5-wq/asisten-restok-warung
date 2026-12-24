import { afterEach, expect, test, vi } from "vitest";
import { api } from "@/lib/api";
import { perintahBelanja, perintahStok, type HasilRun } from "@/lib/asisten";
import akun from "@/mock/akun.json";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

test("demo menyajikan langkah bertahap dan melanjutkan run setelah keputusan", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "1");
  vi.useFakeTimers({ toFake: ["Date"] });
  const post = (isi: unknown) => ({
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(isi),
  });
  const id = crypto.randomUUID();
  const run = `/api/agen/run/${id}` as const;
  await api("/api/auth/login", post(akun));
  await api("/api/agen/run", post({ pesan: perintahBelanja, run_id: id, lanjutan: false }));

  const awal = await api<HasilRun>(run);
  expect(awal.status).toBe("berjalan");
  expect(awal.langkah.map(({ jenis }) => jenis)).toEqual(["rencana"]);
  expect(awal.aksi).toBeNull();
  vi.advanceTimersByTime(5000);
  const draf = await api<HasilRun>(run);
  expect(draf).toMatchObject({
    status: "menunggu_persetujuan",
    aksi: { tool: "kirim_pesanan", argumen: { subtotal: 840000, ongkir: 20000, total: 860000 } },
  });
  const aksi = draf.aksi;
  if (aksi?.tool !== "kirim_pesanan") throw new Error("Draf pesanan tidak tersedia");
  const terimaAwal = `/api/aksi/${aksi.id}/setujui` as const;
  const items = aksi.argumen.items;
  await expect(api(terimaAwal, post({ jumlah: [{ produk_id: items[0].produk_id, jumlah: 0 }] })))
    .rejects.toMatchObject({ status: 400 });

  await api(`/api/aksi/${aksi.id}/tolak`, post({ alasan: "Kurangi jumlah" }));
  await expect(api("/api/agen/run")).resolves.toContainEqual(expect.objectContaining({
    id, perintah: perintahBelanja, status: "berjalan", keputusan: "ditolak",
    dibuat_pada: awal.langkah[0].dibuat_pada,
  }));
  expect((await api<HasilRun>(run)).status).toBe("berjalan");
  await expect(api(terimaAwal, post({}))).rejects.toMatchObject({ status: 409 });
  vi.advanceTimersByTime(3000);
  const revisi = await api<HasilRun>(run);
  expect(revisi.aksi?.id).not.toBe(aksi.id);
  expect(revisi.aksi).toMatchObject({ tool: "kirim_pesanan", argumen: { total: 440000 } });

  await api(`/api/aksi/${revisi.aksi!.id}/setujui`, post({ jumlah: [{ produk_id: items[0].produk_id, jumlah: 1 }] }));
  vi.advanceTimersByTime(1000);
  const selesai = await api<HasilRun>(run);
  expect(selesai.status).toBe("selesai");
  expect(selesai.langkah.at(-1)?.teks).toContain("Rp275.000");

  await api("/api/agen/run", post({ pesan: perintahStok, run_id: id, lanjutan: true }));
  vi.advanceTimersByTime(1000);
  const lanjutan = await api<HasilRun>(run);
  expect(lanjutan.langkah).toHaveLength(selesai.langkah.length + 2);
  expect(lanjutan.langkah.at(-1)?.teks).toContain("Stok menipis");
  await expect(api("/api/agen/run")).resolves.toContainEqual(expect.objectContaining({
    id, perintah: perintahBelanja, status: "selesai", keputusan: "disetujui",
    dibuat_pada: awal.langkah[0].dibuat_pada,
  }));
});
