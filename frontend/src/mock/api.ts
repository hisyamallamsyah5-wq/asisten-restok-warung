import akun from "./akun.json";
import akunKasir from "./akun-kasir.json";
import akunAgen from "./akun-agen.json";
import akunPengelola from "./akun-pengelola.json";
import { jumlahPersetujuanDemo, resetRunDemo, responsAsistenMock } from "./asisten";
import { responsLaporanMock } from "./laporan";
import { bacaKatalog, bacaPenyalur, daftarPenyalur, resetPenyalurMock, responsPenyalurMock, sesiAgen } from "./penyalur";
import produkAwal from "./produk.json";
import wilayah from "./wilayah.json";
import type { ItemKeranjang, Pengguna, Produk, ProdukUbah, Sesi, StrukLengkap } from "@/lib/types";

type DataKasir = { produk: Produk[]; struk: StrukLengkap[]; nonaktif?: string[] };
type PemilikBaru = {
  id: string; nama_warung: string; wilayah_id: string; alamat: string; email: string; sidikPassword: string;
};
type Pembayaran = {
  items: ItemKeranjang[];
  metode: StrukLengkap["metode"];
  uang_diterima: number;
};

const kunciDemo = "restok-warung-kasir-demo";
const kunciPendaftaran = "restok-warung-pendaftaran-mock";
const kunciKasir = "restok-akun-kasir-mock";
const idAgenDemo = "30000000-0000-4000-8000-000000000001";
const cookieAgen = "sesi=restok-agen-";
type KasirBaru = { id: string; email: string; warung_id: string; sidikPassword: string };

function daftarKasir(): KasirBaru[] {
  return JSON.parse(localStorage.getItem(kunciKasir) ?? "[]");
}

function sesiKasir(kasir: KasirBaru): Sesi | null {
  const pemilik = daftarPemilik().find(({ id }) => id === kasir.warung_id);
  const warung = pemilik ? sesiPendaftaran(pemilik) : kasir.warung_id === pemilikDemo.warung_id ? pemilikDemo : null;
  return warung && { ...warung, email: kasir.email, peran: "kasir" };
}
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
  { akun: akunPengelola, cookie: "sesi=restok-pengelola-demo",
    sesi: { ...pemilikDemo, email: akunPengelola.email, peran: "pengelola", warung_id: null, nama_warung: null } },
];
const karakterStruk = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const tanggalStruk = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function daftarPemilik(): PemilikBaru[] {
  return JSON.parse(localStorage.getItem(kunciPendaftaran) ?? "[]");
}

function kunciWarung(id: string) {
  return id === pemilikDemo.warung_id ? kunciDemo : `${kunciDemo}:${id}`;
}

function bacaData(warungId: string): DataKasir {
  const tersimpan = localStorage.getItem(kunciWarung(warungId));
  const data: DataKasir = tersimpan ? JSON.parse(tersimpan)
    : { produk: warungId === pemilikDemo.warung_id ? produkAwal : [], struk: [] };
  const katalog = bacaKatalog();
  return {
    ...data,
    produk: data.produk.flatMap((barang) => {
      const katalogId = barang.katalog_id ?? produkAwal.find(({ id }) => id === barang.id)?.katalog_id;
      const item = katalog.find(({ id }) => id === katalogId);
      return item ? [{ ...barang, katalog_id: item.id, nama: item.nama, kategori: item.kategori, satuan: item.satuan }] : [];
    }),
    struk: data.struk.map((nota) => ({ ...nota, nama_warung: nota.nama_warung ?? pemilikDemo.nama_warung })),
  };
}

function produkAktif(data: DataKasir) {
  return data.produk.filter((item) => !data.nonaktif?.includes(item.id));
}

function simpanTransaksi(warungId: string, namaWarung: string, { items, metode, uang_diterima }: Pembayaran): Response {
  if (items.length === 0 || items.some(({ jumlah }) => !Number.isSafeInteger(jumlah) || jumlah < 1)) {
    return Response.json({ error: "Jumlah barang harus lebih dari 0" }, { status: 400 });
  }

  const data = bacaData(warungId);
  const { produk, struk } = data;
  const aktif = produkAktif(data);
  const jumlahPerProduk = new Map<string, number>();
  for (const { produk_id, jumlah } of items) {
    jumlahPerProduk.set(produk_id, (jumlahPerProduk.get(produk_id) ?? 0) + jumlah);
  }

  const rincian: StrukLengkap["items"] = [];
  for (const [id, jumlah] of jumlahPerProduk) {
    const barang = aktif.find((baris) => baris.id === id);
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
    nama_warung: namaWarung,
    nomor_struk,
    dibuat_pada: sekarang.toISOString(),
    metode,
    total,
    uang_diterima: metode === "tunai" ? uang_diterima : total,
    kembalian,
    items: rincian,
  };
  const sesudah: DataKasir = {
    ...data,
    produk: produk.map((barang) => ({
      ...barang,
      stok: barang.stok - (jumlahPerProduk.get(barang.id) ?? 0),
    })),
    struk: [...struk, nota],
  };
  localStorage.setItem(kunciWarung(warungId), JSON.stringify(sesudah));
  return Response.json({ nomor_struk, total, kembalian });
}

function bacaSesiDemo(): Sesi | null {
  const cookie = document.cookie.split("; ");
  const sesiTetap = akunDemo.find((demo) => cookie.includes(demo.cookie))?.sesi;
  if (sesiTetap) return sesiTetap;
  const agen = cookie.find((nilai) => nilai.startsWith(cookieAgen));
  if (agen) return sesiAgen(agen.slice(cookieAgen.length));
  const kasir = daftarKasir().find(({ id }) => cookie.includes(`sesi=restok-kasir-${id}`));
  if (kasir) return sesiKasir(kasir);
  const pemilik = daftarPemilik().find(({ id }) => cookie.includes(`sesi=restok-mock-${id}`));
  return pemilik ? sesiPendaftaran(pemilik) : null;
}

function sesiPendaftaran(pemilik: PemilikBaru): Sesi {
  return { ...pemilikDemo, email: pemilik.email, warung_id: pemilik.id, nama_warung: pemilik.nama_warung, demo: false };
}

function pasangSesi(cookie: string, sesi: Sesi, status = 200): Response {
  document.cookie = `${cookie}; Path=/; SameSite=Lax`;
  return bacaSesiDemo()?.email === sesi.email
    ? Response.json(sesi, { status })
    : Response.json({ error: "Sesi demo tidak bisa disimpan di browser ini" }, { status: 503 });
}

async function sidikPassword(id: string, password: string): Promise<string> {
  const byte = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${id}:${password}`));
  return Array.from(new Uint8Array(byte), (nilai) => nilai.toString(16).padStart(2, "0")).join("");
}

function emailTerpakai(email: string): boolean {
  return akunAgen.email === email || akunDemo.some((data) => data.akun.email === email)
    || daftarKasir().some((data) => data.email === email)
    || daftarPemilik().some((data) => data.email === email)
    || bacaPenyalur().some((data) => data.akun?.email === email);
}

function penggunaWarung(sesi: Sesi): Pengguna[] {
  const pengguna: Pengguna[] = [{ id: sesi.warung_id!, email: sesi.email, peran: "pemilik" }];
  if (sesi.demo) pengguna.push({ id: "kasir-demo", email: akunKasir.email, peran: "kasir" });
  for (const { id, email, warung_id } of daftarKasir()) {
    if (warung_id === sesi.warung_id) pengguna.push({ id, email, peran: "kasir" });
  }
  return pengguna;
}

async function buatKasir(warung_id: string, isi: Record<string, unknown>) {
  const email = typeof isi.email === "string" ? isi.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+$/.test(email) || typeof isi.password !== "string" || isi.password.length < 8) {
    return Response.json({ error: "Masukkan email yang benar dan password minimal 8 karakter" }, { status: 400 });
  }
  if (emailTerpakai(email)) return Response.json({ error: "Email sudah terdaftar" }, { status: 409 });
  const id = crypto.randomUUID();
  const sidik = await sidikPassword(id, isi.password);
  localStorage.setItem(kunciKasir, JSON.stringify([...daftarKasir(), { id, email, warung_id, sidikPassword: sidik }]));
  return Response.json({ id, email, peran: "kasir" }, { status: 201 });
}

async function daftarWarung(form: Record<string, unknown>): Promise<Response> {
  const teks = (nama: string) => typeof form[nama] === "string" ? form[nama].trim() : "";
  const nama_warung = teks("nama_warung");
  const wilayah_id = teks("wilayah_id");
  const alamat = teks("alamat");
  const email = teks("email").toLowerCase();
  const password = typeof form.password === "string" ? form.password : "";
  if (!nama_warung || !alamat || !wilayah.some((item) => item.id === wilayah_id) || !/^[^\s@]+@[^\s@]+$/.test(email) || password.length < 8) {
    return Response.json({ error: "Periksa data warung, wilayah, email, dan password minimal 8 karakter" }, { status: 400 });
  }
  const pemilik = daftarPemilik();
  if (emailTerpakai(email)) {
    return Response.json({ error: "Email sudah terdaftar" }, { status: 409 });
  }
  const id = crypto.randomUUID();
  const baru = { id, nama_warung, wilayah_id, alamat, email, sidikPassword: await sidikPassword(id, password) };
  localStorage.setItem(kunciPendaftaran, JSON.stringify([...pemilik, baru]));
  return pasangSesi(`sesi=restok-mock-${id}`, sesiPendaftaran(baru), 201);
}

function ringkasDasbor(warungId: string): Response {
  const data = bacaData(warungId);
  const { struk } = data;
  const hariIni = tanggalStruk.format(new Date());
  const transaksiHariIni = struk.filter((nota) => tanggalStruk.format(new Date(nota.dibuat_pada)) === hariIni);
  return Response.json({
    omzet_hari_ini: transaksiHariIni.reduce((omzet, nota) => omzet + nota.total, 0),
    jumlah_transaksi_hari_ini: transaksiHariIni.length,
    stok_menipis: produkAktif(data).filter((barang) => barang.stok < barang.stok_minimum),
    aksi_menunggu: jumlahPersetujuanDemo(warungId === pemilikDemo.warung_id ? undefined : warungId),
  });
}

function terimaBarang(warungId: string, id: string, jumlah: number): Response {
  if (!Number.isSafeInteger(jumlah) || jumlah <= 0) {
    return Response.json({ error: "Validasi: jumlah harus lebih dari 0" }, { status: 400 });
  }
  const data = bacaData(warungId);
  const barang = produkAktif(data).find((item) => item.id === id);
  if (!barang) return Response.json({ error: "Produk tidak ditemukan" }, { status: 404 });
  const hasil: Produk = { ...barang, stok: barang.stok + jumlah };
  data.produk = data.produk.map((item) => item.id === id ? hasil : item);
  localStorage.setItem(kunciWarung(warungId), JSON.stringify(data));
  return Response.json(hasil);
}

async function ubahDataDemo(kerjakan: () => Response | Promise<Response>): Promise<Response> {
  // Satukan penulisan demo dari beberapa tab pada browser yang sama.
  return navigator.locks ? navigator.locks.request(kunciDemo, kerjakan) : kerjakan();
}

function ubahProduk(warungId: string, metode: "POST" | "PUT" | "DELETE", id: string, isi: Record<string, unknown>): Response {
  const data = bacaData(warungId);
  const lama = produkAktif(data).find((item) => item.id === id);
  if (metode !== "POST" && !lama) return Response.json({ error: "Produk tidak ditemukan" }, { status: 404 });
  if (metode === "DELETE") {
    data.nonaktif = [...(data.nonaktif ?? []), id];
    localStorage.setItem(kunciWarung(warungId), JSON.stringify(data));
    return Response.json({ ok: true });
  }

  const { harga_jual, harga_beli_terakhir, stok_minimum, stok } = isi;
  const angka = [harga_jual, harga_beli_terakhir, stok_minimum, ...(metode === "POST" ? [stok] : [])];
  if (angka.some((nilai) => typeof nilai !== "number" || !Number.isSafeInteger(nilai) || nilai < 0)) {
    return Response.json({ error: "Harga dan stok harus berupa bilangan bulat minimal 0" }, { status: 400 });
  }
  const perubahan = { harga_jual, harga_beli_terakhir, stok_minimum } as ProdukUbah;
  if (lama) {
    const hasil = { ...lama, ...perubahan };
    data.produk = data.produk.map((item) => item.id === id ? hasil : item);
    localStorage.setItem(kunciWarung(warungId), JSON.stringify(data));
    return Response.json(hasil);
  }
  const pilihan = bacaKatalog().find((item) => item.id === isi.katalog_id && item.aktif);
  if (!pilihan) return Response.json({ error: "Barang katalog tidak ditemukan" }, { status: 400 });
  if (data.produk.some((item) => item.katalog_id === pilihan.id)) {
    return Response.json({ error: "Barang sudah ada di warung" }, { status: 409 });
  }
  const { nama, kategori, satuan } = pilihan;
  const hasil: Produk = {
    id: crypto.randomUUID(), katalog_id: pilihan.id, nama, kategori, satuan, ...perubahan, stok: stok as number,
  };
  data.produk.push(hasil);
  localStorage.setItem(kunciWarung(warungId), JSON.stringify(data));
  return Response.json(hasil, { status: 201 });
}

export async function responsMock(path: string, init?: RequestInit): Promise<Response> {
  const metode = init?.method?.toUpperCase() ?? "GET";
  try {
    if (metode === "GET" && path === "/api/wilayah") return Response.json(wilayah);
    if (metode === "POST" && path === "/api/auth/daftar" && typeof init?.body === "string") {
      const form = JSON.parse(init.body);
      return await ubahDataDemo(() => daftarWarung(form));
    }
    if (metode === "POST" && path === "/api/auth/daftar-agen" && typeof init?.body === "string") {
      const form = JSON.parse(init.body);
      return await ubahDataDemo(() => daftarPenyalur(form, emailTerpakai, sidikPassword, pasangSesi));
    }
    if (metode === "GET" && path.startsWith("/api/struk/")) {
      const nomor = decodeURIComponent(path.slice("/api/struk/".length));
      const warung = [pemilikDemo.warung_id, ...daftarPemilik().map(({ id }) => id)];
      let nota: StrukLengkap | undefined;
      for (const id of warung) {
        nota = bacaData(id).struk.find((item) => item.nomor_struk === nomor);
        if (nota) break;
      }
      return nota
        ? Response.json(nota)
        : Response.json({ error: "Struk tidak ditemukan" }, { status: 404 });
    }

    if (metode === "POST" && path === "/api/auth/login" && typeof init?.body === "string") {
      const data = JSON.parse(init.body);
      const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
      const password = typeof data.password === "string" ? data.password : "";
      const demo = akunDemo.find((data) => data.akun.email === email && data.akun.password === password);
      if (demo) return pasangSesi(demo.cookie, demo.sesi);
      const kasir = daftarKasir().find((item) => item.email === email);
      if (kasir && kasir.sidikPassword === await sidikPassword(kasir.id, password)) {
        const sesi = sesiKasir(kasir);
        if (sesi) return pasangSesi(`sesi=restok-kasir-${kasir.id}`, sesi);
      }
      const agen = bacaPenyalur().find((item) => item.akun?.email === email);
      const idAgen = agen?.profil.id ?? idAgenDemo;
      const sandiAgenCocok = agen?.akun
        ? agen.akun.sidikPassword === await sidikPassword(idAgen, password)
        : akunAgen.email === email && akunAgen.password === password;
      if (sandiAgenCocok) {
        const sesi = sesiAgen(idAgen);
        if (sesi) return pasangSesi(`${cookieAgen}${idAgen}`, sesi);
      }
      const pemilik = daftarPemilik().find((item) => item.email === email);
      return pemilik && pemilik.sidikPassword === await sidikPassword(pemilik.id, password)
        ? pasangSesi(`sesi=restok-mock-${pemilik.id}`, sesiPendaftaran(pemilik))
        : Response.json({ error: "Email atau password salah" }, { status: 401 });
    }

    const sesi = bacaSesiDemo();
    if (!sesi) return Response.json({ error: "Silakan masuk dulu" }, { status: 401 });

    if (metode === "GET" && path === "/api/auth/saya") return Response.json(sesi);
    if (metode === "POST" && path === "/api/auth/logout") {
      document.cookie = "sesi=; Path=/; SameSite=Lax; Max-Age=0";
      return Response.json({ ok: true });
    }
    if (/^\/api\/(katalog|penyalur|pengelola)(\/|$)/.test(path)) {
      const daerah = sesi.warung_id === pemilikDemo.warung_id ? wilayah[0].id
        : daftarPemilik().find(({ id }) => id === sesi.warung_id)?.wilayah_id ?? "";
      const isi = typeof init?.body === "string" ? JSON.parse(init.body) : init?.body;
      const jawab = () => responsPenyalurMock(path, metode, isi, sesi, daerah);
      return metode === "GET" ? jawab() : await ubahDataDemo(jawab);
    }
    const { warung_id: warungId, nama_warung: namaWarung } = sesi;
    if (!warungId || !namaWarung) return Response.json({ error: "Khusus warung" }, { status: 403 });
    if (metode === "GET" && path === "/api/produk") {
      const produk = produkAktif(bacaData(warungId));
      return Response.json(sesi.peran === "kasir"
        ? produk.map((barang) => ({ ...barang, harga_beli_terakhir: null }))
        : produk);
    }
    if (metode === "POST" && path === "/api/transaksi" && typeof init?.body === "string") {
      const pembayaran: Pembayaran = JSON.parse(init.body);
      return await ubahDataDemo(() => simpanTransaksi(warungId, namaWarung, pembayaran));
    }
    if (sesi.peran !== "pemilik") return Response.json({ error: "Khusus pemilik" }, { status: 403 });
    if (path === "/api/pengguna") {
      if (metode === "GET") return Response.json(penggunaWarung(sesi));
      if (metode === "POST" && typeof init?.body === "string") {
        const isi = JSON.parse(init.body);
        return await ubahDataDemo(() => buatKasir(warungId, isi));
      }
    }
    if (metode === "GET" && path === "/api/dasbor") return ringkasDasbor(warungId);
    if (metode === "GET" && (path === "/api/laporan" || path.startsWith("/api/laporan/"))) {
      return responsLaporanMock(path, sesi.demo);
    }
    if (metode === "POST" && path === "/api/produk" && typeof init?.body === "string") {
      const isi = JSON.parse(init.body);
      return await ubahDataDemo(() => ubahProduk(warungId, "POST", "", isi));
    }
    const itemProduk = /^\/api\/produk\/([^/]+)$/.exec(path);
    if (itemProduk && (metode === "PUT" || metode === "DELETE")) {
      const isi = metode === "PUT" && typeof init?.body === "string" ? JSON.parse(init.body) : {};
      return await ubahDataDemo(() => ubahProduk(warungId, metode, decodeURIComponent(itemProduk[1]), isi));
    }
    if (path.startsWith("/api/agen/run") || path.startsWith("/api/aksi/")) {
      const baca = () => responsAsistenMock(path, metode, init?.body, produkAktif(bacaData(warungId)),
        warungId === pemilikDemo.warung_id ? undefined : warungId);
      return metode === "POST" ? await ubahDataDemo(baca) : baca();
    }

    const cocokProduk = /^\/api\/produk\/([^/]+)\/terima$/.exec(path);
    if (metode === "POST" && cocokProduk && typeof init?.body === "string") {
      const { jumlah } = JSON.parse(init.body);
      const id = decodeURIComponent(cocokProduk[1]);
      return await ubahDataDemo(() => terimaBarang(warungId, id, jumlah));
    }
    if (metode === "POST" && path === "/api/demo/reset") {
      if (!sesi.demo) return Response.json({ error: "Khusus warung demo" }, { status: 403 });
      return await ubahDataDemo(() => {
        localStorage.removeItem(kunciDemo);
        resetRunDemo();
        resetPenyalurMock();
        return Response.json({ ok: true });
      });
    }
  } catch {
    return Response.json({ error: "Data demo tidak bisa diakses di browser ini" }, { status: 500 });
  }
  return Response.json({ error: "Data contoh untuk permintaan ini belum tersedia" }, { status: 404 });
}
