import akun from "./akun.json";
import akunKasir from "./akun-kasir.json";
import { jumlahPersetujuanDemo, resetRunDemo, responsAsistenMock } from "./asisten";
import produkAwal from "./produk.json";
import type { ItemKeranjang, Produk, Sesi, StrukLengkap } from "@/lib/types";

type DataKasir = { produk: Produk[]; struk: StrukLengkap[] };
type Pembayaran = {
  items: ItemKeranjang[];
  metode: StrukLengkap["metode"];
  uang_diterima: number;
};

const kunciDemo = "restok-warung-kasir-demo";
const pemilikDemo = {
  email: akun.email,
  peran: "pemilik",
  warung_id: "20000000-0000-4000-8000-000000000001",
  nama_warung: "Warung Restok",
  penyalur_id: null,
  nama_penyalur: null,
  demo: true,
} satisfies Sesi;
const akunDemo: { akun: typeof akun; cookie: string; sesi: Sesi }[] = [
  { akun, cookie: "sesi=restok-warung-demo", sesi: pemilikDemo },
  { akun: akunKasir, cookie: "sesi=restok-kasir-demo", sesi: { ...pemilikDemo, email: akunKasir.email, peran: "kasir" } },
];
const karakterStruk = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const tanggalStruk = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function bacaData(): DataKasir {
  const tersimpan = localStorage.getItem(kunciDemo);
  if (!tersimpan) return { produk: produkAwal, struk: [] };

  const data: DataKasir = JSON.parse(tersimpan);
  return {
    produk: data.produk.flatMap((barang) => {
      const katalogId = barang.katalog_id ?? produkAwal.find(({ id }) => id === barang.id)?.katalog_id;
      return katalogId ? [{ ...barang, katalog_id: katalogId }] : [];
    }),
    struk: data.struk.map((nota) => ({ ...nota, nama_warung: nota.nama_warung ?? pemilikDemo.nama_warung })),
  };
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
  const akhiran = Array.from(crypto.getRandomValues(new Uint32Array(6)), (angka) =>
    karakterStruk[angka % karakterStruk.length],
  ).join("");
  const nomor_struk = `${awalan}${String(urutan).padStart(4, "0")}-${akhiran}`;
  const kembalian = metode === "tunai" ? uang_diterima - total : 0;
  const nota: StrukLengkap = {
    nama_warung: pemilikDemo.nama_warung,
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

function bacaSesiDemo(): Sesi | null {
  const cookie = document.cookie.split("; ");
  return akunDemo.find((demo) => cookie.includes(demo.cookie))?.sesi ?? null;
}

function ringkasDasbor(): Response {
  const { produk, struk } = bacaData();
  const hariIni = tanggalStruk.format(new Date());
  const transaksiHariIni = struk.filter((nota) => tanggalStruk.format(new Date(nota.dibuat_pada)) === hariIni);
  return Response.json({
    omzet_hari_ini: transaksiHariIni.reduce((omzet, nota) => omzet + nota.total, 0),
    jumlah_transaksi_hari_ini: transaksiHariIni.length,
    stok_menipis: produk.filter((barang) => barang.stok < barang.stok_minimum),
    aksi_menunggu: jumlahPersetujuanDemo(),
  });
}

function terimaBarang(id: string, jumlah: number): Response {
  if (!Number.isSafeInteger(jumlah) || jumlah <= 0) {
    return Response.json({ error: "Validasi: jumlah harus lebih dari 0" }, { status: 400 });
  }
  const data = bacaData();
  const barang = data.produk.find((item) => item.id === id);
  if (!barang) return Response.json({ error: "Produk tidak ditemukan" }, { status: 404 });
  const hasil: Produk = { ...barang, stok: barang.stok + jumlah };
  data.produk = data.produk.map((item) => item.id === id ? hasil : item);
  localStorage.setItem(kunciDemo, JSON.stringify(data));
  return Response.json(hasil);
}

async function ubahDataDemo(kerjakan: () => Response): Promise<Response> {
  // Satukan penulisan demo dari beberapa tab pada browser yang sama.
  return navigator.locks ? navigator.locks.request(kunciDemo, kerjakan) : kerjakan();
}

export async function responsMock(path: string, init?: RequestInit): Promise<Response> {
  const metode = init?.method?.toUpperCase() ?? "GET";
  try {
    if (metode === "GET" && path.startsWith("/api/struk/")) {
      const nomor = decodeURIComponent(path.slice("/api/struk/".length));
      const nota = bacaData().struk.find((item) => item.nomor_struk === nomor);
      return nota
        ? Response.json(nota)
        : Response.json({ error: "Struk tidak ditemukan" }, { status: 404 });
    }

    if (metode === "POST" && path === "/api/auth/login" && typeof init?.body === "string") {
      const { email, password } = JSON.parse(init.body);
      const demo = akunDemo.find((data) => data.akun.email === email && data.akun.password === password);
      if (!demo) {
        return Response.json({ error: "Email atau password salah" }, { status: 401 });
      }
      // Cookie ini hanya penanda sesi dalam mode mock di browser.
      document.cookie = `${demo.cookie}; Path=/; SameSite=Lax`;
      return bacaSesiDemo()?.peran === demo.sesi.peran
        ? Response.json(demo.sesi)
        : Response.json({ error: "Sesi demo tidak bisa disimpan di browser ini" }, { status: 503 });
    }

    const sesi = bacaSesiDemo();
    if (!sesi) return Response.json({ error: "Silakan masuk dulu" }, { status: 401 });

    if (metode === "GET" && path === "/api/auth/saya") return Response.json(sesi);
    if (metode === "POST" && path === "/api/auth/logout") {
      document.cookie = "sesi=; Path=/; SameSite=Lax; Max-Age=0";
      return Response.json({ ok: true });
    }
    if (metode === "GET" && path === "/api/produk") {
      const { produk } = bacaData();
      return Response.json(sesi.peran === "kasir"
        ? produk.map((barang) => ({ ...barang, harga_beli_terakhir: null }))
        : produk);
    }
    if (metode === "POST" && path === "/api/transaksi" && typeof init?.body === "string") {
      const pembayaran: Pembayaran = JSON.parse(init.body);
      return await ubahDataDemo(() => simpanTransaksi(pembayaran));
    }
    if (sesi.peran !== "pemilik") return Response.json({ error: "Khusus pemilik" }, { status: 403 });
    if (metode === "GET" && path === "/api/dasbor") return ringkasDasbor();
    if (path.startsWith("/api/agen/run") || path.startsWith("/api/aksi/")) {
      const baca = () => responsAsistenMock(path, metode, init?.body, bacaData().produk);
      return metode === "POST" ? await ubahDataDemo(baca) : baca();
    }

    const cocokProduk = /^\/api\/produk\/([^/]+)\/terima$/.exec(path);
    if (metode === "POST" && cocokProduk && typeof init?.body === "string") {
      const { jumlah } = JSON.parse(init.body);
      const id = decodeURIComponent(cocokProduk[1]);
      return await ubahDataDemo(() => terimaBarang(id, jumlah));
    }
    if (metode === "POST" && path === "/api/demo/reset") {
      return await ubahDataDemo(() => {
        localStorage.removeItem(kunciDemo);
        resetRunDemo();
        return Response.json({ ok: true });
      });
    }
  } catch {
    return Response.json({ error: "Data demo tidak bisa diakses di browser ini" }, { status: 500 });
  }
  return Response.json({ error: "Data contoh untuk permintaan ini belum tersedia" }, { status: 404 });
}
