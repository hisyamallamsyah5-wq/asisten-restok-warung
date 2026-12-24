import { objek } from "@/lib/asisten";
import type { HargaPenyalur, KatalogBarang, Penawaran, PenyalurIsi, PenyalurSaya, Sesi, WilayahLayanan } from "@/lib/types";
import akunAgen from "./akun-agen.json";
import produkAwal from "./produk.json";
import wilayah from "./wilayah.json";
import { pratinjau, templateHarga, terapkanUnggahan, petakan, type UnggahanMock } from "./unggahan";

export type DataPenyalur = {
  unggahan?: UnggahanMock[];
  profil: PenyalurSaya;
  akun?: { email: string; sidikPassword: string };
  wilayah: WilayahLayanan[];
  harga: HargaPenyalur[];
};

const kunci = "restok-penyalur-mock";
const kunciKatalog = "restok-katalog-mock";
const tanggalAwal = "2026-12-22T03:00:00Z";
const katalogAwal: KatalogBarang[] = produkAwal.map(({ katalog_id, nama, kategori, satuan }) =>
  ({ id: katalog_id, nama, kategori, satuan, aktif: true }));
const penyalurAwal: DataPenyalur[] = ["Agen Maju", "Grosir Rukun", "Agen Sinar", "Agen Pesisir", "Grosir Mekar"]
  .map((nama, indeks) => ({
    profil: {
      id: `30000000-0000-4000-8000-00000000000${indeks + 1}`,
      nama, email: indeks === 0 ? akunAgen.email : `agen-${indeks + 1}@restok.example`,
      telepon: `08000000000${indeks + 1}`, nib: `000000000000${indeks + 1}`, alamat: "Jalan Contoh",
      status: indeks === 4 ? "menunggu" : "terverifikasi",
      alasan_tolak: null, aktif: true, dibuat_pada: tanggalAwal,
    },
    wilayah: [{ wilayah_id: wilayah[indeks === 3 ? 1 : 0].id, ongkir: 20000 - indeks * 2500 }],
    harga: katalogAwal.slice(0, 7 - indeks).map(({ id, nama: barang, satuan }, urutan) => ({
      katalog_id: id, nama: barang, satuan,
      harga: (produkAwal[urutan].harga_beli_terakhir ?? 1000) + indeks * 250,
      minimal_order: indeks + 1, diperbarui_pada: tanggalAwal,
    })),
  }));

const gagal = (error: string, status = 400) => Response.json({ error }, { status });
const tidakAda = () => gagal("Data tidak ditemukan", 404);
const bilangan = (nilai: unknown, minimum: number): nilai is number =>
  typeof nilai === "number" && Number.isSafeInteger(nilai) && nilai >= minimum;

function isiProfil(isi: Record<string, unknown>): PenyalurIsi | null {
  const teks = (nama: string) => typeof isi[nama] === "string" ? isi[nama].trim() : "";
  const profil = { nama: teks("nama"), telepon: teks("telepon"), email: teks("email").toLowerCase(), nib: teks("nib"), alamat: teks("alamat") };
  return Object.values(profil).every(Boolean) && /^[^\s@]+@[^\s@]+$/.test(profil.email)
    ? profil : null;
}

export function bacaKatalog(): KatalogBarang[] {
  const data = localStorage.getItem(kunciKatalog);
  return data ? JSON.parse(data) : katalogAwal;
}

export function bacaPenyalur(): DataPenyalur[] {
  const data = localStorage.getItem(kunci);
  return data ? JSON.parse(data) : penyalurAwal;
}

export function resetPenyalurMock() {
  const idPenyalur = new Set(penyalurAwal.map(({ profil }) => profil.id));
  const idKatalog = new Set(katalogAwal.map(({ id }) => id));
  localStorage.setItem(kunci, JSON.stringify([...penyalurAwal, ...bacaPenyalur().filter(({ profil }) => !idPenyalur.has(profil.id))]));
  localStorage.setItem(kunciKatalog, JSON.stringify([...katalogAwal, ...bacaKatalog().filter(({ id }) => !idKatalog.has(id))]));
}

export function sesiAgen(id: string): Sesi | null {
  const penyalur = bacaPenyalur().find(({ profil }) => profil.id === id && profil.aktif);
  if (!penyalur) return null;
  const { profil, akun } = penyalur;
  return {
    peran: "penyalur", email: akun?.email ?? akunAgen.email, penyalur_id: id, nama_penyalur: profil.nama,
    warung_id: null, nama_warung: null, demo: !akun,
  };
}

export async function daftarPenyalur(
  form: Record<string, unknown>,
  emailTerpakai: (email: string) => boolean,
  sidikPassword: (id: string, password: string) => Promise<string>,
  pasang: (cookie: string, sesi: Sesi, status: number) => Response,
) {
  const profil = isiProfil(form);
  if (!profil || typeof form.password !== "string" || form.password.length < 8) {
    return gagal("Periksa data usaha, email, dan password minimal 8 karakter");
  }
  if (emailTerpakai(profil.email)) return gagal("Email sudah terdaftar", 409);
  const id = crypto.randomUUID();
  const agen: DataPenyalur = {
    profil: { ...profil, id, status: "menunggu", alasan_tolak: null, aktif: true, dibuat_pada: new Date().toISOString() },
    akun: { email: profil.email, sidikPassword: await sidikPassword(id, form.password) },
    wilayah: [], harga: [],
  };
  localStorage.setItem(kunci, JSON.stringify([...bacaPenyalur(), agen]));
  return pasang(`sesi=restok-agen-${id}`, sesiAgen(id)!, 201);
}

function dataHarga(data: DataPenyalur, katalog: KatalogBarang[]) {
  return data.harga.flatMap((harga) => {
    const barang = katalog.find(({ id }) => id === harga.katalog_id);
    return barang ? [{ ...harga, nama: barang.nama, satuan: barang.satuan }] : [];
  });
}

function kelolaKatalog(path: string, metode: string, sesi: Sesi, isi: Record<string, unknown> | null, katalog: KatalogBarang[]) {
  if (metode === "GET" && path === "/api/katalog") {
    return Response.json(sesi.peran === "pengelola" ? katalog : katalog.filter(({ aktif }) => aktif));
  }
  if (sesi.peran !== "pengelola") return gagal("Khusus pengelola", 403);
  const tambah = metode === "POST" && path === "/api/katalog";
  const lama = metode === "PUT" ? katalog.find(({ id }) => path === `/api/katalog/${id}`) : undefined;
  if (!tambah && !lama) return tidakAda();
  const nama = typeof isi?.nama === "string" ? isi.nama.trim() : "";
  const kategori = typeof isi?.kategori === "string" ? isi.kategori.trim() : "";
  const satuan = lama?.satuan ?? (typeof isi?.satuan === "string" ? isi.satuan.trim() : "");
  if (!nama || !kategori || !satuan || (lama && typeof isi?.aktif !== "boolean")) return gagal("Lengkapi data barang");
  if (katalog.some((barang) => barang.id !== lama?.id && barang.nama.toLowerCase() === nama.toLowerCase())) {
    return gagal("Nama barang sudah ada", 409);
  }
  const barang = { id: lama?.id ?? crypto.randomUUID(), nama, kategori, satuan, aktif: lama ? isi?.aktif === true : true };
  const hasil = lama ? katalog.map((item) => item.id === lama.id ? barang : item) : [...katalog, barang];
  localStorage.setItem(kunciKatalog, JSON.stringify(hasil));
  return Response.json(barang, { status: tambah ? 201 : 200 });
}

function pasar(path: string, metode: string, semua: DataPenyalur[], katalog: KatalogBarang[], daerah: string, isi: Record<string, unknown> | null) {
  const layak = semua.flatMap((agen) => {
    const layanan = agen.wilayah.find(({ wilayah_id }) => wilayah_id === daerah);
    return agen.profil.aktif && agen.profil.status === "terverifikasi" && layanan ? [{ agen, ongkir: layanan.ongkir }] : [];
  });
  if (metode === "GET" && path === "/api/penyalur") {
    return Response.json(layak.map(({ agen: { profil: { id, nama, telepon, email, alamat } }, ongkir }) =>
      ({ id, nama, telepon, email, alamat, ongkir })));
  }
  if (metode !== "POST" || path !== "/api/penyalur/banding") return tidakAda();
  const barang = Array.isArray(isi?.barang) ? isi.barang.map(objek) : [];
  if (!barang.length || barang.some((item) =>
    !item || !bilangan(item.jumlah, 1) || !katalog.some(({ id, aktif }) => aktif && id === item.katalog_id))
    || new Set(barang.map((item) => item?.katalog_id)).size !== barang.length) {
    return gagal("Pilih barang aktif dan isi jumlah lebih dari 0");
  }
  const hasil: Penawaran[] = layak.map(({ agen, ongkir }) => {
    const tidak_tersedia: string[] = [];
    const daftarHarga = dataHarga(agen, katalog);
    const items = barang.flatMap((item) => {
      const id = item?.katalog_id as string;
      const harga = daftarHarga.find(({ katalog_id }) => katalog_id === id);
      if (!harga) {
        tidak_tersedia.push(id);
        return [];
      }
      const jumlah_pesan = Math.max(item?.jumlah as number, harga.minimal_order);
      return [{
        katalog_id: id, nama: harga.nama, satuan: harga.satuan, harga: harga.harga,
        minimal_order: harga.minimal_order, jumlah_pesan, subtotal: harga.harga * jumlah_pesan,
      }];
    });
    const subtotal = items.reduce((nilai, item) => nilai + item.subtotal, 0);
    return { penyalur_id: agen.profil.id, nama_penyalur: agen.profil.nama, items, tidak_tersedia, subtotal, ongkir, total: subtotal + ongkir };
  });
  return Response.json(hasil.sort((a, b) => b.items.length - a.items.length || a.total - b.total));
}

export function responsPenyalurMock(
  path: string, metode: string, data: unknown, sesi: Sesi, daerah: string,
): Response | Promise<Response> {
  const isi = objek(data);
  const katalog = bacaKatalog();
  if (path === "/api/katalog" || path.startsWith("/api/katalog/")) {
    if (sesi.peran === "kasir") return gagal("Khusus pemilik", 403);
    return kelolaKatalog(path, metode, sesi, isi, katalog);
  }
  const semua = bacaPenyalur();
  if (path === "/api/penyalur" || path === "/api/penyalur/banding") {
    return sesi.peran === "pemilik" ? pasar(path, metode, semua, katalog, daerah, isi) : gagal("Khusus pemilik", 403);
  }
  const rutePengelola = path.startsWith("/api/pengelola/");
  if (sesi.peran !== (rutePengelola ? "pengelola" : "penyalur")) return gagal("Akses tidak tersedia untuk peran ini", 403);
  if (metode === "GET" && path === "/api/pengelola/penyalur") {
    return Response.json(semua.map(({ profil }) => profil).sort((a, b) => Number(b.status === "menunggu") - Number(a.status === "menunggu")));
  }
  const bagian = path.split("/");
  const id = rutePengelola ? bagian[4] : sesi.penyalur_id;
  const agen = semua.find(({ profil }) => profil.id === id);
  if (!agen) return tidakAda();
  function simpan(pengganti: DataPenyalur, hasil: unknown, status = 200) {
    localStorage.setItem(kunci, JSON.stringify(semua.map((item) => item === agen ? pengganti : item)));
    return Response.json(hasil, { status });
  }
  const sub = rutePengelola ? bagian[5] : bagian[4];
  if (!rutePengelola && path.startsWith("/api/penyalur/saya/")) {
    const aktif = katalog.filter((item) => item.aktif);
    if (metode === "GET" && path === "/api/penyalur/saya/template") return templateHarga(aktif);
    if (metode === "POST" && path === "/api/penyalur/saya/unggahan") {
      return pratinjau(data instanceof FormData ? data.get("berkas") : null, aktif).then((hasil) => {
        if (hasil instanceof Response) return hasil;
        const publik = { id: hasil.id, nama_berkas: hasil.nama_berkas, status: hasil.status, contoh: hasil.contoh, pemetaan: hasil.pemetaan, baris: hasil.baris };
        return simpan({ ...agen, unggahan: [...(agen.unggahan ?? []), hasil] }, publik, 201);
      });
    }
    if (metode === "PUT" && sub === "unggahan" && bagian.length === 7 && bagian[6] === "kolom") {
      const unggahan = agen.unggahan?.find((item) => item.id === bagian[5]);
      if (!unggahan) return tidakAda();
      const hasil = petakan(unggahan, isi, aktif);
      return hasil instanceof Response ? hasil : simpan(agen, { id: hasil.id, nama_berkas: hasil.nama_berkas, status: hasil.status, contoh: hasil.contoh, pemetaan: hasil.pemetaan, baris: hasil.baris });
    }
    if (metode === "POST" && sub === "unggahan" && bagian.length === 7 && bagian[6] === "simpan") {
      const hasil = terapkanUnggahan(agen, bagian[5], isi?.baris, aktif);
      return hasil instanceof Response ? hasil : simpan(agen, hasil);
    }
  }
  if (metode === "GET" && sub === "harga" && bagian.length === (rutePengelola ? 6 : 5)) return Response.json(dataHarga(agen, katalog));
  if (rutePengelola) {
    if (metode !== "POST" || sub !== "verifikasi" || bagian.length !== 6) return tidakAda();
    const alasan = typeof isi?.alasan === "string" ? isi.alasan.trim() : "";
    if (typeof isi?.disetujui !== "boolean" || (!isi.disetujui && !alasan)) return gagal("Alasan penolakan wajib diisi");
    const profil: PenyalurSaya = { ...agen.profil, status: isi.disetujui ? "terverifikasi" : "ditolak", alasan_tolak: isi.disetujui ? null : alasan };
    return simpan({ ...agen, profil }, profil);
  }
  if (path === "/api/penyalur/saya") {
    if (metode === "GET") return Response.json(agen.profil);
    if (metode !== "PUT") return tidakAda();
    const perubahan = isi && isiProfil(isi);
    if (!perubahan) return gagal("Lengkapi profil dan masukkan email yang benar");
    const ulang = perubahan.nama !== agen.profil.nama || perubahan.nib !== agen.profil.nib;
    const profil: PenyalurSaya = { ...agen.profil, ...perubahan, ...(ulang ? { status: "menunggu", alasan_tolak: null } : {}) };
    return simpan({ ...agen, profil }, profil);
  }
  if (path === "/api/penyalur/saya/wilayah") {
    if (metode === "GET") return Response.json(agen.wilayah);
    if (metode !== "PUT") return tidakAda();
    const layanan = isi?.wilayah;
    if (!Array.isArray(layanan)) return gagal("Pilihan wilayah tidak valid");
    const hasil: WilayahLayanan[] = [];
    for (const nilai of layanan) {
      const baris = objek(nilai);
      const { wilayah_id, ongkir } = baris ?? {};
      if (typeof wilayah_id !== "string" || !wilayah.some((item) => item.id === wilayah_id)
        || hasil.some((item) => item.wilayah_id === wilayah_id) || !bilangan(ongkir, 0)) {
        return gagal("Gunakan wilayah yang tersedia dan ongkir minimal 0");
      }
      hasil.push({ wilayah_id, ongkir });
    }
    return simpan({ ...agen, wilayah: hasil }, hasil);
  }
  if (sub !== "harga" || bagian.length !== 6) return tidakAda();
  const katalogId = decodeURIComponent(bagian[5]);
  const sisa = agen.harga.filter(({ katalog_id }) => katalog_id !== katalogId);
  if (metode === "DELETE") {
    return sisa.length === agen.harga.length ? tidakAda() : simpan({ ...agen, harga: sisa }, { ok: true });
  }
  const barang = katalog.find((item) => item.id === katalogId && item.aktif);
  if (metode !== "PUT" || !barang) return tidakAda();
  if (!bilangan(isi?.harga, 1) || !bilangan(isi?.minimal_order, 1)) return gagal("Harga dan minimal pesanan harus lebih dari 0");
  const harga = { katalog_id: barang.id, nama: barang.nama, satuan: barang.satuan,
    harga: isi.harga, minimal_order: isi.minimal_order, diperbarui_pada: new Date().toISOString() };
  return simpan({ ...agen, harga: [...sisa, harga] }, harga);
}
