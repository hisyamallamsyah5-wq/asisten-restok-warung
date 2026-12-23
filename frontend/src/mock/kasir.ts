import produkAwal from "./produk.json";
import type { ItemKeranjang, Produk, StrukLengkap } from "@/lib/types";

type DataKasir = { produk: Produk[]; struk: StrukLengkap[] };
type Pembayaran = {
  items: ItemKeranjang[];
  metode: StrukLengkap["metode"];
  uang_diterima: number;
};

const kunciDemo = "restok-warung-kasir-demo";
const tanggalStruk = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function bacaData(): DataKasir {
  const tersimpan = localStorage.getItem(kunciDemo);
  return tersimpan ? JSON.parse(tersimpan) : { produk: produkAwal, struk: [] };
}

function simpanTransaksi({ items, metode, uang_diterima }: Pembayaran): Response {
  if (items.length === 0 || items.some(({ jumlah }) => !Number.isSafeInteger(jumlah) || jumlah < 1)) {
    return Response.json({ error: "Jumlah barang harus lebih dari 0" }, { status: 400 });
  }

  const { produk, struk } = bacaData();
  const jumlahPerProduk = new Map<string, number>();
  for (const { produk_id, jumlah } of items) {
    jumlahPerProduk.set(produk_id, (jumlahPerProduk.get(produk_id) ?? 0) + jumlah);
  }

  const rincian: StrukLengkap["items"] = [];
  for (const [id, jumlah] of jumlahPerProduk) {
    const barang = produk.find((baris) => baris.id === id);
    if (!barang || jumlah > barang.stok) {
      return Response.json({ error: `Stok tidak cukup: ${barang?.nama ?? "Barang"}` }, { status: 409 });
    }
    const { nama, harga_jual } = barang;
    rincian.push({ nama, jumlah, harga_jual, subtotal: jumlah * harga_jual });
  }

  const total = rincian.reduce((jumlah, item) => jumlah + item.subtotal, 0);
  if (metode === "tunai" && (!Number.isSafeInteger(uang_diterima) || uang_diterima < total)) {
    return Response.json({ error: "Uang kurang" }, { status: 400 });
  }

  const sekarang = new Date();
  const awalan = `TRX-${tanggalStruk.format(sekarang).replaceAll("-", "")}-`;
  const urutan = struk.filter((nota) => nota.nomor_struk.startsWith(awalan)).length + 1;
  const nomor_struk = `${awalan}${String(urutan).padStart(4, "0")}`;
  const kembalian = metode === "tunai" ? uang_diterima - total : 0;
  const nota: StrukLengkap = {
    nomor_struk,
    dibuat_pada: sekarang.toISOString(),
    metode,
    total,
    uang_diterima: metode === "tunai" ? uang_diterima : total,
    kembalian,
    items: rincian,
  };
  const sesudah: DataKasir = {
    produk: produk.map((barang) => ({
      ...barang,
      stok: barang.stok - (jumlahPerProduk.get(barang.id) ?? 0),
    })),
    struk: [...struk, nota],
  };
  localStorage.setItem(kunciDemo, JSON.stringify(sesudah));
  return Response.json({ nomor_struk, total, kembalian });
}

export async function responsKasirMock(path: string, init?: RequestInit): Promise<Response> {
  const metode = init?.method?.toUpperCase() ?? "GET";
  try {
    if (metode === "GET" && path === "/api/produk") return Response.json(bacaData().produk);

    if (metode === "POST" && path === "/api/transaksi" && typeof init?.body === "string") {
      const pembayaran: Pembayaran = JSON.parse(init.body);
      // Satukan penulisan demo dari beberapa tab pada browser yang sama.
      if (navigator.locks) {
        return await navigator.locks.request(kunciDemo, () => simpanTransaksi(pembayaran));
      }
      return simpanTransaksi(pembayaran);
    }

    if (metode === "GET" && path.startsWith("/api/struk/")) {
      const nomor = decodeURIComponent(path.slice("/api/struk/".length));
      const nota = bacaData().struk.find((item) => item.nomor_struk === nomor);
      return nota
        ? Response.json(nota)
        : Response.json({ error: "Struk tidak ditemukan" }, { status: 404 });
    }
  } catch {
    return Response.json({ error: "Data demo tidak bisa diakses di browser ini" }, { status: 500 });
  }
  return Response.json({ error: "Data contoh untuk permintaan ini belum tersedia" }, { status: 404 });
}
