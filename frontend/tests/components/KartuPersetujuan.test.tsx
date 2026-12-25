import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import KartuPersetujuan from "@/components/asisten/KartuPersetujuan";
import type { AksiTertunda } from "@/lib/types";
import { handlerKeputusan } from "../msw-handlers";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(() => vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", ""));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

const aksi: AksiTertunda = {
  id: "aksi-uji", run_id: "run-uji", tool: "kirim_pesanan", status: "menunggu", alasan_tolak: null,
  argumen: {
    pesanan_id: "pesanan-uji", penyalur_id: "penyalur-uji", nama_penyalur: "Agen Maju",
    budget: 2000000, subtotal: 840000, ongkir: 20000, total: 860000,
    items: [{ produk_id: "beras", nama: "Beras Medium", satuan: "kg", jumlah: 84, harga_beli: 10000, alasan: "Stok menipis" }],
  },
};

test("menampilkan Agen, subtotal, ongkir, total, dan anggaran", () => {
  render(<KartuPersetujuan aksi={aksi} lanjutkan={vi.fn()} />);
  expect(screen.getByText("Agen Maju")).toBeVisible();
  expect(screen.getByText("Rp840.000")).toBeVisible();
  expect(screen.getByText("Rp20.000")).toBeVisible();
  expect(screen.getByText("Rp860.000")).toBeVisible();
  expect(screen.getByText("Rp2.000.000")).toBeVisible();
});

test("mengunci tombol Setujui dan mengirim keputusan hanya sekali", async () => {
  const kirim = vi.fn();
  const lanjutkan = vi.fn();
  server.use(handlerKeputusan("setujui", async () => {
    kirim();
    await delay(250);
    return HttpResponse.json({ status: "disetujui" });
  }));
  const pengguna = userEvent.setup();
  render(<KartuPersetujuan aksi={aksi} lanjutkan={lanjutkan} />);

  await pengguna.dblClick(screen.getByRole("button", { name: "Setujui" }));
  expect(screen.getByRole("button", { name: "Memproses..." })).toBeDisabled();
  await vi.waitFor(() => expect(lanjutkan).toHaveBeenCalledTimes(1));
  expect(kirim).toHaveBeenCalledTimes(1);
});

test("menampilkan pesan 400 dari server setelah jumlah diubah", async () => {
  const kirim = vi.fn();
  server.use(handlerKeputusan("setujui", async (request) => {
    kirim(await request.json());
    return HttpResponse.json({ error: "Validasi: jumlah melebihi batas" }, { status: 400 });
  }));
  const pengguna = userEvent.setup();
  render(<KartuPersetujuan aksi={aksi} lanjutkan={vi.fn()} />);

  await pengguna.click(screen.getByRole("button", { name: "Ubah jumlah" }));
  const input = screen.getByLabelText("Jumlah Beras Medium");
  await pengguna.clear(input);
  await pengguna.type(input, "1");
  await pengguna.click(screen.getByRole("button", { name: "Setujui" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Validasi: jumlah melebihi batas");
  expect(kirim).toHaveBeenCalledWith({ jumlah: [{ produk_id: "beras", jumlah: 1 }] });
});

test("menonaktifkan Setujui jika jumlah kosong, nol, atau desimal", async () => {
  const pengguna = userEvent.setup();
  render(<KartuPersetujuan aksi={aksi} lanjutkan={vi.fn()} />);

  await pengguna.click(screen.getByRole("button", { name: "Ubah jumlah" }));
  const input = screen.getByLabelText("Jumlah Beras Medium");
  const setujui = screen.getByRole("button", { name: "Setujui" });

  await pengguna.clear(input);
  expect(setujui).toBeDisabled();
  expect(screen.getByRole("alert")).toHaveTextContent("bilangan bulat minimal 1");

  await pengguna.type(input, "0");
  expect(setujui).toBeDisabled();

  await pengguna.clear(input);
  await pengguna.type(input, "1.5");
  expect(setujui).toBeDisabled();

  await pengguna.clear(input);
  await pengguna.type(input, "12");
  expect(setujui).toBeEnabled();
});

test("pesanan tanpa anggaran tetap bisa disetujui", () => {
  if (aksi.tool !== "kirim_pesanan") throw new Error("Contoh harus berupa pesanan");
  render(<KartuPersetujuan aksi={{ ...aksi, argumen: { ...aksi.argumen, budget: null } }} lanjutkan={vi.fn()} />);
  expect(screen.getByText("Tanpa batas anggaran")).toBeVisible();
  expect(screen.getByRole("button", { name: "Setujui" })).toBeEnabled();
});

test("meminta alasan penolakan dan menampilkan 409 dari server", async () => {
  const kirim = vi.fn();
  server.use(handlerKeputusan("tolak", async (request) => {
    kirim(await request.json());
    return HttpResponse.json({ error: "Sudah diputuskan" }, { status: 409 });
  }));
  const pengguna = userEvent.setup();
  render(<KartuPersetujuan aksi={aksi} lanjutkan={vi.fn()} />);

  await pengguna.click(screen.getByRole("button", { name: "Tolak" }));
  await pengguna.click(screen.getByRole("button", { name: "Kirim penolakan" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Alasan penolakan wajib diisi");
  expect(kirim).not.toHaveBeenCalled();
  await pengguna.type(screen.getByLabelText("Alasan penolakan"), "Stok masih cukup");
  await pengguna.click(screen.getByRole("button", { name: "Kirim penolakan" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Sudah diputuskan");
  expect(kirim).toHaveBeenCalledExactlyOnceWith({ alasan: "Stok masih cukup" });
});

test("menampilkan harga lama, harga baru, dan alasan perubahan harga", () => {
  render(<KartuPersetujuan aksi={{
    ...aksi, tool: "ubah_harga_jual",
    argumen: { produk_id: "telur", nama: "Telur Ayam", harga_lama: 2500, harga_baru: 2800, alasan: "Harga beli naik" },
  }} lanjutkan={vi.fn()} />);
  for (const teks of ["Rp2.500", "Rp2.800", "Harga beli naik"]) {
    expect(screen.getByText(teks)).toBeVisible();
  }
});
