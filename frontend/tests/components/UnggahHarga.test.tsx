import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import UnggahHarga from "@/components/penyalur/UnggahHarga";

const simpan = vi.fn();
const server = setupServer(
  http.post("*/api/penyalur/saya/unggahan/uji/simpan", async ({ request }) => {
    simpan(await request.json());
    return HttpResponse.json({ tersimpan: 1 });
  }),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllEnvs(); });
afterAll(() => server.close());

test("deteksi gagal membuka pilihan manual dan menerapkan pemetaan lewat API", async () => {
  const data = { id: "manual", status: "pratinjau", nama_berkas: "sendiri.xlsx",
    contoh: [["Barang toko", "Biaya"]], pemetaan: null, baris: [] };
  const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json(data))
    .mockResolvedValueOnce(Response.json({ ...data, pemetaan: { baris_judul: 0, nama_barang: 0, harga: 1, satuan: null, minimal_order: null } }));
  const pengguna = userEvent.setup();
  render(<UnggahHarga katalog={[]} setelahSimpan={vi.fn()} />);
  await pengguna.upload(screen.getByLabelText("Berkas Excel"), new File(["uji"], "sendiri.xlsx"));
  await pengguna.click(screen.getByRole("button", { name: "Unggah" }));
  expect(await screen.findByText(/Kolom belum dikenali/)).toBeVisible();
  expect(screen.getByRole("button", { name: "Simpan" })).toBeDisabled();
  await pengguna.click(screen.getByRole("button", { name: "Terapkan kolom" }));
  expect(fetch).toHaveBeenLastCalledWith("/api/penyalur/saya/unggahan/manual/kolom", expect.objectContaining({
    method: "PUT", body: JSON.stringify({ baris_judul: 0, nama_barang: 0, harga: 1, satuan: null, minimal_order: null }),
  }));
});

test("harga hanya dibaca, baris salah dikunci, dan Simpan hanya mengirim pilihan katalog", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "");
  // jsdom dan Node memakai implementasi File berbeda. Periksa multipart sebelum serialisasi.
  const unggah = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json({
    id: "uji", status: "pratinjau", nama_berkas: "harga.xlsx",
    contoh: [["nama_barang", "satuan", "harga", "minimal_order"]],
    pemetaan: { baris_judul: 0, nama_barang: 0, harga: 2, satuan: 1, minimal_order: 3 }, baris: [
      { nomor: 2, nama_asli: "Gula", satuan_asli: "kg", harga: 17500, minimal_order: 2, status: "perlu_dicek", katalog_id: null, pesan: null },
      { nomor: 3, nama_asli: "Gula rusak", satuan_asli: "kg", harga: null, minimal_order: 1, status: "salah", katalog_id: null, pesan: "Harga tidak valid" },
    ],
  }, { status: 201 }));
  const pengguna = userEvent.setup();
  render(<UnggahHarga katalog={[{ id: "gula", nama: "Gula Pasir", satuan: "kg", kategori: "Sembako", aktif: true }]} setelahSimpan={vi.fn()} />);
  await pengguna.upload(screen.getByLabelText("Berkas Excel"), new File(["uji"], "harga.xlsx"));
  await pengguna.click(screen.getByRole("button", { name: "Unggah" }));
  const harga = await screen.findByText("Rp17.500");
  expect(unggah).toHaveBeenCalledWith("/api/penyalur/saya/unggahan", expect.objectContaining({ method: "POST", body: expect.any(FormData) }));
  expect((unggah.mock.calls[0][1]?.body as FormData).get("berkas")).toMatchObject({ name: "harga.xlsx" });
  expect(harga.closest("input, textarea, [contenteditable=true]")).toBeNull();
  expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
  expect(screen.getByLabelText("Barang baris 3")).toBeDisabled();
  await pengguna.selectOptions(screen.getByLabelText("Barang baris 2"), "gula");
  await pengguna.click(screen.getByRole("button", { name: "Simpan" }));
  expect(await screen.findByText("1 harga tersimpan.")).toBeVisible();
  expect(simpan).toHaveBeenCalledExactlyOnceWith({ baris: [{ nomor: 2, katalog_id: "gula" }, { nomor: 3, katalog_id: null }] });
});
