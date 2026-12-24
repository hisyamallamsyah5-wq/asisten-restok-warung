import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import KartuPersetujuan from "@/components/asisten/KartuPersetujuan";
import type { AksiTertunda } from "@/lib/types";

const aksi: AksiTertunda = { id: "aksi", run_id: "run", tool: "kirim_pesanan", status: "menunggu", alasan_tolak: null,
  argumen: { pesanan_id: "pesanan", penyalur_id: "agen", nama_penyalur: "Agen Maju", budget: 100000,
    subtotal: 40000, ongkir: 5000, total: 45000,
    items: [{ produk_id: "gula", nama: "Gula Pasir", satuan: "kg", jumlah: 2, harga_beli: 20000, alasan: "Stok menipis" }] } };
afterEach(cleanup);
test("sisa budget dihitung dari rincian dan mengikuti pratinjau perubahan jumlah", async () => {
  const pengguna = userEvent.setup();
  render(<KartuPersetujuan aksi={aksi} lanjutkan={vi.fn()} />);
  expect(screen.getByText("Sisa budget").nextElementSibling).toHaveTextContent("Rp55.000");
  await pengguna.click(screen.getByRole("button", { name: "Ubah jumlah" }));
  const jumlah = screen.getByRole("spinbutton", { name: "Jumlah Gula Pasir" });
  await pengguna.clear(jumlah);
  await pengguna.type(jumlah, "3");
  expect(screen.getByText("Sisa budget").nextElementSibling).toHaveTextContent("Rp35.000");
  expect(screen.getByRole("button", { name: "Setujui" })).toBeEnabled();
});
