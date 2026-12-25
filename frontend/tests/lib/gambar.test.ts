import { afterEach, describe, expect, test } from "vitest";
import {
  bacaFotoProduk,
  bacaFotoUntukBarang,
  hapusFotoProduk,
  inisialProduk,
  simpanFotoProduk,
  validasiDataFoto,
} from "@/lib/gambar";

const contohPng = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

afterEach(() => {
  window.localStorage.clear();
});

describe("penyimpanan foto produk pemilik warung", () => {
  test("menyimpan, membaca, dan menghapus foto terisolasi per warung", () => {
    simpanFotoProduk("gula", contohPng, "warung-a");
    expect(bacaFotoProduk("gula", "warung-a")).toBe(contohPng);
    expect(bacaFotoProduk("gula", "warung-b")).toBeNull();
    expect(bacaFotoUntukBarang("gula", "Gula Pasir", "warung-a")).toBe(contohPng);

    hapusFotoProduk("gula", "warung-a");
    expect(bacaFotoProduk("gula", "warung-a")).toBeNull();
  });

  test("menolak data URL selain gambar yang valid", () => {
    expect(validasiDataFoto(contohPng)).toBe(true);
    expect(validasiDataFoto("javascript:alert(1)")).toBe(false);
    expect(validasiDataFoto("data:text/html;base64,PHNjcmlwdD4=")).toBe(false);
    expect(() => simpanFotoProduk("gula", "https://contoh.invalid/a.png", "warung-a")).toThrow();
  });

  test("menghasilkan inisial tipografi bersih saat belum ada foto", () => {
    expect(inisialProduk("Gula Pasir")).toBe("GP");
    expect(inisialProduk("Beras")).toBe("BE");
    expect(inisialProduk("   ")).toBe("PR");
  });
});
