import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import NavAdmin from "@/components/NavAdmin";
import AngkaBergerak from "@/components/tampilan/AngkaBergerak";
import { formatRupiah } from "@/lib/format";

vi.mock("next/navigation", () => ({ usePathname: () => "/admin/agen" }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test("menu Lainnya membuka seluruh menu sekunder dan dapat ditutup", async () => {
  const pengguna = userEvent.setup();
  render(<NavAdmin />);
  await pengguna.click(screen.getByRole("button", { name: "Lainnya" }));
  const dialog = screen.getByRole("dialog", { name: "Menu lainnya" });
  for (const label of ["Agen", "Laporan", "Riwayat", "Akun kasir"]) {
    expect(within(dialog).getByRole("link", { name: label })).toHaveAttribute("href", expect.stringContaining("/admin/"));
  }
  await pengguna.click(within(dialog).getByRole("button", { name: "Tutup menu" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("reduced motion langsung menampilkan nilai akhir saat nilai berubah", () => {
  vi.stubGlobal("IntersectionObserver", class {});
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  const halaman = render(<AngkaBergerak nilai={18000} format={formatRupiah} />);
  expect(screen.getByText("Rp18.000")).toBeVisible();
  halaman.rerender(<AngkaBergerak nilai={12000} format={formatRupiah} />);
  expect(screen.getByText("Rp12.000")).toBeVisible();
});
