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

test("harga hanya dibaca, baris salah dikunci, dan Simpan hanya mengirim pilihan katalog", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "");
  // jsdom dan Node memakai implementasi File berbeda. Periksa multipart sebelum serialisasi.
  const unggah = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json({
    id: "uji", status: "pratinjau", nama_berkas: "harga.xlsx", baris: [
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
