import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import LaporanPage from "@/app/admin/laporan/page";
import RiwayatPage from "@/app/admin/riwayat/page";

const laporan = {
  id: "pekan-ini", periode_mulai: "2026-12-21", periode_selesai: "2026-12-24",
  dibuat_pada: "2026-12-24T03:30:00Z",
};
const sebelumnya = {
  id: "pekan-lalu", periode_mulai: "2026-12-14", periode_selesai: "2026-12-20",
  dibuat_pada: "2026-12-20T03:30:00Z",
};
const server = setupServer(
  http.get("*/api/laporan", () => HttpResponse.json([laporan, sebelumnya])),
  http.get("*/api/laporan/pekan-ini", () => HttpResponse.json({
    ...laporan,
    isi: "## Ringkasan\n\nOmzet **Rp120.000**.\n\n| Barang | Terjual |\n| --- | --- |\n| Beras | 2 kg |",
  })),
  http.get("*/api/laporan/pekan-lalu", () => HttpResponse.json({
    ...sebelumnya, isi: "## Laporan sebelumnya\n\n- Gula Pasir",
  })),
  http.get("*/api/agen/run", () => HttpResponse.json([
    { id: "r1", perintah: "Cek stok sekarang", dibuat_pada: laporan.dibuat_pada, status: "selesai", keputusan: null },
    { id: "r2", perintah: "Siapkan stok", dibuat_pada: sebelumnya.dibuat_pada, status: "menunggu_persetujuan", keputusan: "ditolak" },
    { id: "r3", perintah: "Tinjau harga", dibuat_pada: sebelumnya.dibuat_pada, status: "selesai", keputusan: "disetujui" },
  ])),
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(() => vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", ""));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

test("membuka laporan terbaru, merender tabel Markdown, lalu mencetak laporan yang dipilih", async () => {
  const cetak = vi.spyOn(window, "print").mockImplementation(() => {});
  const pengguna = userEvent.setup();
  render(<LaporanPage />);
  expect(await screen.findByRole("heading", { name: "Ringkasan" })).toBeVisible();
  expect(within(screen.getByRole("table")).getByRole("cell", { name: "2 kg" })).toBeVisible();
  await pengguna.click(screen.getByRole("button", { name: /14 Des 2026.*20 Des 2026/ }));
  expect(await screen.findByRole("heading", { name: "Laporan sebelumnya" })).toBeVisible();
  expect(screen.queryByRole("heading", { name: "Ringkasan" })).not.toBeInTheDocument();
  await pengguna.click(screen.getByRole("button", { name: "Unduh PDF" }));
  expect(cetak).toHaveBeenCalledTimes(1);
});

test("menampilkan waktu WIB, status run, dan hasil persetujuan", async () => {
  render(<RiwayatPage />);
  expect(await screen.findByText("24 Des 2026, 10.30")).toBeVisible();
  expect(screen.getByText("Cek stok sekarang")).toBeVisible();
  expect(screen.getByText("Menunggu persetujuan")).toBeVisible();
  expect(screen.getByText("Ditolak")).toBeVisible();
  expect(screen.getByText("Disetujui")).toBeVisible();
});
