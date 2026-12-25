import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import PerjalananRestok from "@/components/tampilan/PerjalananRestok";

afterEach(cleanup);

test("perjalanan restok menampilkan tiga pemberhentian yang menaut ke bagian terkait", () => {
  render(<PerjalananRestok />);

  const bagian = screen.getByRole("region", { name: "Dari rak kosong sampai terisi lagi" });
  expect(bagian).toHaveAttribute("id", "perjalanan");

  const tujuan = [
    ["Warung", /Stok menipis\? Catat di kasir/, "#kasir"],
    ["Gudang Agen", /Bandingkan harga \+ ongkir/, "#agen"],
    ["Rak Terisi", /Kamu yang setujui/, "#persetujuan"],
  ] as const;

  for (const [nama, teks, href] of tujuan) {
    expect(within(bagian).getByRole("heading", { name: nama, level: 3 })).toBeVisible();
    expect(within(bagian).getByRole("link", { name: teks })).toHaveAttribute("href", href);
  }
});
