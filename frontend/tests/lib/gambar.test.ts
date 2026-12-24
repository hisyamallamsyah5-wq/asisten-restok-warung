import { describe, expect, test } from "vitest";
import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { gambarProduk } from "@/lib/gambar";

describe("gambar lokal barang", () => {
  test.each([
    [" GULA PASIR ", "Sembako", "gula"],
    ["Minyak Goreng", "Sembako", "minyak"],
    ["Beras Medium", "Sembako", "beras"],
    ["Telur Ayam", "Bahan Dapur", "telur"],
    ["Mi Goreng", "Makanan", "mi"],
    ["Susu UHT", "Minuman", "susu"],
    ["Kopi Susu", "Minuman", "kopi-susu"],
    ["Tepung Terigu", "Bahan Dapur", "tepung"],
    ["Barang baru", "Minuman", "kategori-minuman"],
    ["Barang baru", "Kategori baru", "cadangan"],
  ])("%s mendapat gambar dan cadangan yang tepat", (nama, kategori, berkas) => {
    const src = gambarProduk(nama, kategori);
    expect(src).toBe(`/gambar/${berkas}.webp`);
    const path = resolve("public", src.slice(1));
    expect(existsSync(path)).toBe(true);
    expect(statSync(path).size).toBeLessThan(80 * 1024);
  });
});
