import { objek } from "@/lib/asisten";
import type { BarisUnggahan, HargaPenyalur, KatalogBarang, Unggahan, PemetaanKolom } from "@/lib/types";
import type { DataPenyalur } from "./penyalur";

const kolom = ["nama_barang", "satuan", "harga", "minimal_order"];
const gagal = (error: string, status = 400) => Response.json({ error }, { status });

export async function templateHarga(katalog: KatalogBarang[]) {
  const { Workbook } = await import("exceljs");
  const buku = new Workbook();
  buku.addWorksheet("Harga").addRow(kolom);
  const daftar = buku.addWorksheet("Katalog");
  daftar.addRow(["nama_barang", "satuan"]);
  for (const item of katalog) daftar.addRow([item.nama, item.satuan]);
  return new Response(await buku.xlsx.writeBuffer(), {
    headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
  });
}

function angka(nilai: unknown) {
  if (typeof nilai === "string" && /^(?:Rp\s*)?(?:[0-9]+|[1-9][0-9]{0,2}(?:\.[0-9]{3})+)$/.test(nilai.trim())) {
    nilai = Number(nilai.trim().replace(/^Rp\s*/, "").replaceAll(".", ""));
  }
  return typeof nilai === "number" && Number.isSafeInteger(nilai) && nilai > 0 ? nilai : null;
}

const normal = (nilai: string) => nilai.trim().toLowerCase();
export type UnggahanMock = Unggahan & { isi_mentah: string[][] };
export function petakan(unggahan: UnggahanMock, nilai: unknown, katalog: KatalogBarang[]) {
  if (unggahan.status === "disimpan") return gagal("Unggahan sudah disimpan", 409);
  const p = objek(nilai);
  const sel = unggahan.isi_mentah;
  const lebar = Math.max(...sel.map((baris) => baris.length));
  const valid = (n: unknown, batas: number) => typeof n === "number" && Number.isInteger(n) && n >= 0 && n < batas;
  if (!p || !valid(p.baris_judul, Math.min(sel.length, 10)) ||
    !valid(p.nama_barang, lebar) || !valid(p.harga, lebar) || p.nama_barang === p.harga ||
    ![p.satuan, p.minimal_order].every((n) => n === null || valid(n, lebar))) return gagal("Pemetaan kolom tidak valid");
  const pemetaan = p as PemetaanKolom;
  if (sel.length - pemetaan.baris_judul - 1 > 200) return gagal("Maksimal 200 baris harga");
  const baris: BarisUnggahan[] = [];
  sel.slice(pemetaan.baris_judul + 1).forEach((row, i) => {
    if (!row.some((isi) => isi.trim())) return;
    const nama_asli = (row[pemetaan.nama_barang] ?? "").trim();
    const satuan_asli = pemetaan.satuan === null ? null : (row[pemetaan.satuan] ?? "").trim();
    const harga = angka(row[pemetaan.harga]);
    const minimum = pemetaan.minimal_order === null ? "" : row[pemetaan.minimal_order] ?? "";
    const minimal_order = minimum.trim() === "" ? 1 : angka(minimum);
    const tepat = katalog.find((item) => normal(item.nama) === normal(nama_asli));
    // shortcut: pencocokan AI disimulasikan dengan kata nama, ganti saat backend tersedia.
    const calon = tepat ?? katalog.find((item) => normal(nama_asli).length >= 4 && normal(item.nama).includes(normal(nama_asli)));
    let pesan: string | null = null;
    if (!nama_asli || !harga || !minimal_order) pesan = "Nama, harga dan minimal pesanan harus valid";
    else if (satuan_asli !== null && (!satuan_asli || (calon && normal(calon.satuan) !== normal(satuan_asli)))) pesan = "Satuan berbeda dari katalog";
    const salah = pesan !== null;
    if (!salah && satuan_asli === null) pesan = calon ? "Pastikan harga ini per " + calon.satuan : "Pastikan satuan harga sesuai barang katalog";
    baris.push({ nomor: pemetaan.baris_judul + i + 2, nama_asli, satuan_asli, harga, minimal_order,
      katalog_id: salah ? null : calon?.id ?? null, pesan,
      status: salah ? "salah" : tepat && satuan_asli !== null ? "cocok" : "perlu_dicek" });
  });
  unggahan.pemetaan = pemetaan;
  unggahan.baris = baris;
  return unggahan;
}

export async function pratinjau(berkas: unknown, katalog: KatalogBarang[]) {
  if (!(berkas instanceof File) || !berkas.name.toLowerCase().endsWith(".xlsx")) return gagal("Pilih berkas .xlsx");
  if (berkas.size > 1048576) return gagal("Ukuran berkas maksimal 1 MB");
  const { Workbook } = await import("exceljs");
  const buku = new Workbook();
  try {
    await buku.xlsx.load(await berkas.arrayBuffer());
  } catch {
    return gagal("Berkas Excel tidak bisa dibaca");
  }
  const lembar = buku.worksheets[0];
  if (!lembar || !lembar.rowCount) return gagal("Berkas belum berisi harga");
  if (lembar.columnCount > 20 || lembar.rowCount > 210) return gagal("Maksimal 200 baris data dan 20 kolom");
  const isi_mentah = Array.from({ length: lembar.rowCount }, (_, r) =>
    Array.from({ length: lembar.columnCount }, (_, c) => {
      const cell = lembar.getCell(r + 1, c + 1);
      return cell.type === 6 ? "" : cell.text;
    }));
  const unggahan: UnggahanMock = { id: crypto.randomUUID(), nama_berkas: berkas.name, status: "pratinjau",
    contoh: isi_mentah.slice(0, 10), isi_mentah, pemetaan: null, baris: [] };
  // shortcut: alias kolom mensimulasikan pengenalan AI selama mode mock.
  const alias = { nama_barang: ["nama_barang", "nama barang", "nama produk", "produk", "barang"], harga: ["harga", "harga jual", "harga beli"],
    satuan: ["satuan", "unit"], minimal_order: ["minimal_order", "minimal order", "minimal", "moq"] };
  for (const [baris_judul, row] of unggahan.contoh.entries()) {
    const cari = (nama: keyof typeof alias) => { const i = row.findIndex((isi) => alias[nama].includes(normal(isi))); return i < 0 ? null : i; };
    const nama_barang = cari("nama_barang"), harga = cari("harga");
    if (nama_barang !== null && harga !== null) return petakan(unggahan, { baris_judul, nama_barang, harga, satuan: cari("satuan"), minimal_order: cari("minimal_order") }, katalog);
  }
  return unggahan;
}

export function terapkanUnggahan(agen: DataPenyalur, id: string, pilihan: unknown, katalog: KatalogBarang[]) {
  const unggahan = agen.unggahan?.find((item) => item.id === id);
  if (!unggahan) return gagal("Unggahan tidak ditemukan", 404);
  if (unggahan.status === "disimpan") return gagal("Unggahan sudah disimpan", 409);
  if (!unggahan.pemetaan) return gagal("Pilih kolom terlebih dahulu");
  if (!Array.isArray(pilihan)) return gagal("Pilihan barang tidak valid");
  const perubahan = new Map<string, HargaPenyalur>();
  const nomorBaris = new Set<number>();
  for (const nilai of pilihan) {
    const pilih = objek(nilai);
    const baris = unggahan.baris.find((item) => item.nomor === pilih?.nomor);
    if (!baris || nomorBaris.has(baris.nomor)) return gagal("Nomor baris tidak valid");
    nomorBaris.add(baris.nomor);
    if (pilih?.katalog_id === null) continue;
    const barang = katalog.find((item) => item.id === pilih?.katalog_id);
    if (!barang || baris.status === "salah" || !baris.harga || !baris.minimal_order || (baris.satuan_asli !== null && normal(barang.satuan) !== normal(baris.satuan_asli))) {
      return gagal("Barang atau satuan tidak sesuai pada baris " + baris.nomor);
    }
    if (perubahan.has(barang.id)) return gagal("Barang katalog dipilih lebih dari sekali");
    perubahan.set(barang.id, {
      katalog_id: barang.id, nama: barang.nama, satuan: barang.satuan,
      harga: baris.harga, minimal_order: baris.minimal_order, diperbarui_pada: new Date().toISOString(),
    });
  }
  if (!perubahan.size) return gagal("Pilih minimal satu barang katalog");
  unggahan.status = "disimpan";
  agen.harga = [...agen.harga.filter((item) => !perubahan.has(item.katalog_id)), ...perubahan.values()];
  return { tersimpan: perubahan.size };
}
