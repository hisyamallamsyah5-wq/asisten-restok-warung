import { objek } from "@/lib/asisten";
import type { BarisUnggahan, HargaPenyalur, KatalogBarang, Unggahan } from "@/lib/types";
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
  return typeof nilai === "number" && Number.isSafeInteger(nilai) && nilai > 0 ? nilai : null;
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
  if (!lembar || kolom.some((nama, i) => lembar.getCell(1, i + 1).text.trim() !== nama)) {
    return gagal("Kolom tidak lengkap. Gunakan template harga.");
  }
  if (lembar.rowCount > 201) return gagal("Maksimal 200 baris harga");
  const baris: BarisUnggahan[] = [];
  lembar.eachRow((row, nomor) => {
    if (nomor === 1) return;
    const nama_asli = row.getCell(1).text.trim();
    const satuan_asli = row.getCell(2).text.trim();
    const harga = angka(row.getCell(3).value);
    const minimal_order = angka(row.getCell(4).value);
    const barang = katalog.find((item) => item.nama.toLowerCase() === nama_asli.toLowerCase());
    let pesan = null;
    if (!nama_asli || !satuan_asli) pesan = "Nama dan satuan wajib diisi";
    else if (!harga || !minimal_order) pesan = "Harga dan minimal pesanan harus bilangan bulat positif";
    else if (barang && barang.satuan !== satuan_asli) pesan = "Satuan berbeda dari katalog";
    baris.push({
      nomor, nama_asli, satuan_asli, harga, minimal_order, pesan,
      katalog_id: pesan ? null : barang?.id ?? null,
      status: pesan ? "salah" : barang ? "cocok" : "perlu_dicek",
    });
  });
  if (!baris.length) return gagal("Berkas belum berisi harga");
  const unggahan: Unggahan = { id: crypto.randomUUID(), nama_berkas: berkas.name, status: "pratinjau", baris };
  return unggahan;
}

export function terapkanUnggahan(agen: DataPenyalur, id: string, pilihan: unknown, katalog: KatalogBarang[]) {
  const unggahan = agen.unggahan?.find((item) => item.id === id);
  if (!unggahan) return gagal("Unggahan tidak ditemukan", 404);
  if (unggahan.status === "disimpan") return gagal("Unggahan sudah disimpan", 409);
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
    if (!barang || baris.status === "salah" || !baris.harga || !baris.minimal_order || barang.satuan !== baris.satuan_asli) {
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
