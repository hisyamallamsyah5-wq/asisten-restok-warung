import { expect, test } from "vitest";
import { formatRupiah, formatTanggalWIB } from "@/lib/format";

test("menampilkan Rupiah bulat tanpa spasi setelah Rp", () => {
  expect(formatRupiah(1850000)).toBe("Rp1.850.000");
  expect(formatRupiah(0)).toBe("Rp0");
});

test("menampilkan tanggal dan jam WIB saat UTC masih di tahun sebelumnya", () => {
  expect(formatTanggalWIB("2026-12-31T17:30:00Z")).toBe("1 Jan 2027, 00.30");
});
