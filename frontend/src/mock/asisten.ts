import { objek, perintahBelanja, perintahHarga, perintahStok, type HasilRun } from "@/lib/asisten";
import { formatRupiah } from "@/lib/format";
import type { AksiTertunda, ArgumenKirimPesanan, ArgumenUbahHarga, ItemPesanan, LangkahAgen, Produk, RingkasanRun, StatusRun } from "@/lib/types";
import contoh from "./asisten.json";

type IsiLangkah = Pick<LangkahAgen, "jenis" | "tool" | "input" | "output" | "teks">;
type RunDemo = {
  id: string;
  perintah?: string;
  mulai: number;
  riwayat: LangkahAgen[];
  langkahBaru: LangkahAgen[];
  akhir: StatusRun;
  aksi: AksiTertunda | null;
  diputuskan: string[];
};

const kunciRun = "restok-warung-asisten-demo";

function bacaRun(kunci: string): RunDemo[] {
  const data = localStorage.getItem(kunci);
  return data === null ? [] : JSON.parse(data);
}

function simpanRun(kunci: string, semua: RunDemo[], run: RunDemo) {
  localStorage.setItem(kunci, JSON.stringify([run, ...semua.filter(({ id }) => id !== run.id)]));
}

export function resetRunDemo() {
  localStorage.removeItem(kunciRun);
}

function keadaan(run: RunDemo): HasilRun {
  const terlihat = Math.max(1, Math.floor((Date.now() - run.mulai) / 1000) + 1);
  const tuntas = terlihat >= run.langkahBaru.length;
  return {
    status: tuntas ? run.akhir : "berjalan",
    langkah: [...run.riwayat, ...run.langkahBaru.slice(0, terlihat)],
    aksi: tuntas ? run.aksi : null,
  };
}

function ringkasanRun(run: RunDemo): RingkasanRun {
  const { status, langkah } = keadaan(run);
  const keputusan = langkah.findLast((item) =>
    item.jenis === "persetujuan" && typeof objek(item.output)?.disetujui === "boolean");
  return {
    id: run.id,
    perintah: run.perintah ?? "Perintah lama tidak tersimpan",
    dibuat_pada: langkah[0]?.dibuat_pada ?? new Date(run.mulai).toISOString(),
    status,
    keputusan: keputusan ? (objek(keputusan.output)?.disetujui ? "disetujui" : "ditolak") : null,
  };
}

export function jumlahPersetujuanDemo(warungId?: string): number {
  return bacaRun(warungId ? `${kunciRun}:${warungId}` : kunciRun).filter((run) => keadaan(run).status === "menunggu_persetujuan").length;
}

function isiLangkah(jenis: IsiLangkah["jenis"], teks: string, tool: string | null = null, input: unknown = null, output: unknown = null): IsiLangkah {
  return { jenis, teks, tool, input, output };
}

function fase(run: RunDemo, isi: IsiLangkah[], akhir: StatusRun, aksi: AksiTertunda | null = null): RunDemo {
  const mulai = Date.now();
  const riwayat = [...run.riwayat, ...run.langkahBaru];
  const urutanAwal = riwayat.at(-1)?.urutan ?? 0;
  return {
    ...run, mulai, akhir, aksi, riwayat,
    langkahBaru: isi.map((langkah, indeks) => ({
      ...langkah, run_id: run.id, urutan: urutanAwal + indeks + 1,
      dibuat_pada: new Date(mulai + indeks * 1000).toISOString(),
    })),
  };
}

type RincianAksi = { tool: "kirim_pesanan"; argumen: ArgumenKirimPesanan }
  | { tool: "ubah_harga_jual"; argumen: ArgumenUbahHarga };

function buatAksi(run: RunDemo, rincian: RincianAksi): AksiTertunda {
  return { ...rincian, id: crypto.randomUUID(), run_id: run.id, status: "menunggu", alasan_tolak: null };
}

function buatPesanan(run: RunDemo, items: ItemPesanan[], ringkas: IsiLangkah[]) {
  const subtotal = items.reduce((jumlah, barang) => jumlah + barang.jumlah * barang.harga_beli, 0);
  const total = subtotal + contoh.pesanan.ongkir;
  const aksi = buatAksi(run, { tool: "kirim_pesanan", argumen: { ...contoh.pesanan, pesanan_id: crypto.randomUUID(), items, subtotal, total } });
  return fase(run, [
    ...ringkas,
    isiLangkah("tool", "Draf belanja disusun", "buat_draft_pesanan", { ringkasan: "Barang, jumlah, dan harga Agen" }, { ringkasan: `Total ${formatRupiah(total)}` }),
    isiLangkah("persetujuan", "Menunggu keputusan pemilik", "kirim_pesanan", { ringkasan: contoh.pesanan.nama_penyalur }),
  ], "menunggu_persetujuan", aksi);
}

function jalankan(run: RunDemo, pesan: string, produk: Produk[]): RunDemo {
  const perintah = pesan.trim().toLocaleLowerCase("id-ID");
  if (perintah === perintahBelanja.toLowerCase()) {
    const items = contoh.pesanan.items.flatMap(({ katalog_id, ...rincian }) => {
      const barang = produk.find((item) => item.katalog_id === katalog_id);
      return barang ? [{ ...rincian, produk_id: barang.id, nama: barang.nama, satuan: barang.satuan }] : [];
    });
    if (!items.length) {
      return fase(run, [isiLangkah("jawaban", "Tambahkan Beras Medium, Minyak Goreng, atau Telur Ayam dari katalog untuk mencoba contoh belanja stok.")], "selesai");
    }
    const nama = items.map((item) => item.nama).join(", ");
    return buatPesanan(run, items, [
      isiLangkah("rencana", "Rencana belanja stok", "tulis_rencana", { langkah: contoh.rencana }),
      isiLangkah("tool", "Stok diperiksa", "cek_stok", { ringkasan: "Produk dalam daftar kasir" }, { ringkasan: `${produk.length} produk diperiksa.` }),
      isiLangkah("tool", "Penjualan ditinjau", "lihat_penjualan", { ringkasan: "Penjualan pekan ini" }, { ringkasan: `Produk simulasi: ${nama}.` }),
      isiLangkah("tool", "Penawaran Agen dibandingkan", "bandingkan_agen", { ringkasan: nama }, { ringkasan: contoh.pesanan.nama_penyalur }),
    ]);
  }
  if (perintah === perintahStok.toLowerCase()) {
    const menipis = produk.filter(({ stok, stok_minimum }) => stok < stok_minimum);
    return fase(run, [
      isiLangkah("tool", "Stok diperiksa", "cek_stok", { ringkasan: "Produk dalam daftar kasir" }, { ringkasan: `${menipis.length} produk di bawah stok minimum` }),
      isiLangkah("jawaban", menipis.length
        ? `Stok menipis: ${menipis.map(({ nama, stok, satuan }) => `${nama} (${stok} ${satuan})`).join(", ")}.`
        : produk.length ? "Semua produk memenuhi stok minimum." : "Warung belum punya produk. Tambahkan barang dari katalog untuk mulai memantau stok."),
    ], "selesai");
  }
  if (perintah === perintahHarga.toLowerCase()) {
    const barang = produk.find((item) => item.katalog_id === contoh.harga.katalog_id);
    if (!barang) return fase(run, [isiLangkah("jawaban", "Tambahkan Telur Ayam dari katalog untuk mencoba contoh perubahan harga.")], "selesai");
    const argumen = {
      produk_id: barang.id, nama: barang.nama, harga_lama: barang.harga_jual,
      harga_baru: contoh.harga.harga_baru, alasan: contoh.harga.alasan,
    };
    const aksi = buatAksi(run, { tool: "ubah_harga_jual", argumen });
    return fase(run, [
      isiLangkah("tool", "Harga saat ini diperiksa", "cek_stok", { ringkasan: argumen.nama }, { ringkasan: formatRupiah(argumen.harga_lama) }),
      isiLangkah("persetujuan", "Menunggu persetujuan harga baru", "ubah_harga_jual"),
    ], "menunggu_persetujuan", aksi);
  }
  if (perintah === "simulasi gagal") {
    return fase(run, [isiLangkah("error", "Asisten demo tidak dapat menyelesaikan perintah.")], "gagal");
  }
  return fase(run, [isiLangkah("jawaban", "Mode demo menyediakan contoh cek stok, belanja stok, dan perubahan harga. Pilih salah satu contoh pada kotak perintah.")], "selesai");
}

function errorApi(error: string, status: number): Response {
  return Response.json({ error }, { status });
}

function putuskan(kunci: string, semua: RunDemo[], id: string, tolak: boolean, isi: unknown): Response {
  const run = semua.find((item) => item.aksi?.id === id || item.diputuskan.includes(id));
  if (!run) return errorApi("Aksi tidak ditemukan", 404);
  if (run.diputuskan.includes(id)) return errorApi("Sudah diputuskan", 409);
  const aksi = keadaan(run).aksi;
  if (!aksi) return errorApi("Aksi belum siap diputuskan", 409);
  const data = objek(isi);
  const alasan = typeof data?.alasan === "string" ? data.alasan.trim() : "";
  if (tolak && !alasan) return errorApi("Alasan penolakan wajib diisi", 400);

  const status = tolak ? "ditolak" : "disetujui";
  const sesudah = { ...run, diputuskan: [...run.diputuskan, id] };
  const keputusan = isiLangkah("persetujuan", tolak ? "Pemilik menolak usulan" : "Pemilik menyetujui usulan", aksi.tool, null, {
    ringkasan: alasan || "Disetujui untuk simulasi", disetujui: !tolak,
  });
  const asli = aksi.tool === "kirim_pesanan" ? aksi.argumen.items : [];
  if (tolak && aksi.tool === "kirim_pesanan") {
    const items = asli.map((item) => ({ ...item, jumlah: Math.ceil(item.jumlah / 2) }));
    const rencana = contoh.rencana.slice(-2);
    simpanRun(kunci, semua, buatPesanan(sesudah, items, [
      keputusan, isiLangkah("rencana", "Revisi draf belanja", "tulis_rencana", { langkah: rencana }),
    ]));
  } else {
    const ubahan = data?.jumlah;
    let total = aksi.tool === "kirim_pesanan" ? aksi.argumen.total : 0;
    if (aksi.tool === "kirim_pesanan" && ubahan !== undefined) {
      if (!Array.isArray(ubahan)) return errorApi("Validasi: daftar jumlah tidak sah", 400);
      const jumlahBaru = new Map<string, number>();
      for (const entri of ubahan) {
        const item = objek(entri);
        const id = item?.produk_id;
        const jumlah = item?.jumlah;
        if (typeof jumlah !== "number" || !Number.isSafeInteger(jumlah) || jumlah <= 0) {
          return errorApi("Validasi: jumlah harus lebih dari 0", 400);
        }
        if (typeof id !== "string" || jumlahBaru.has(id) || !asli.some((barang) => barang.produk_id === id)) {
          return errorApi("Validasi: produk tidak sesuai draf", 400);
        }
        jumlahBaru.set(id, jumlah);
      }
      total = asli.reduce((nilai, item) => nilai + item.harga_beli * (jumlahBaru.get(item.produk_id) ?? item.jumlah), aksi.argumen.ongkir);
      if (aksi.argumen.budget !== null && total > aksi.argumen.budget) return errorApi("Validasi: total pesanan melebihi anggaran", 400);
    }
    const jawaban = tolak ? "Usulan perubahan harga demo ditolak."
      : aksi.tool === "kirim_pesanan" ? `Persetujuan pesanan senilai ${formatRupiah(total)} tercatat di demo. Tidak ada email yang dikirim.`
        : "Persetujuan harga tercatat di demo. Harga jual di kasir belum berubah.";
    simpanRun(kunci, semua, fase(sesudah, [keputusan, isiLangkah("jawaban", jawaban)], "selesai"));
  }
  return Response.json({ status });
}

export function responsAsistenMock(path: string, metode: string, body: BodyInit | null | undefined, produk: Produk[], warungId?: string): Response {
  const kunci = warungId ? `${kunciRun}:${warungId}` : kunciRun;
  const semua = bacaRun(kunci);
  if (metode === "POST" && path === "/api/agen/run" && typeof body === "string") {
    const { pesan, run_id, lanjutan } = JSON.parse(body);
    if (typeof pesan !== "string" || !pesan.trim()) return errorApi("Perintah tidak boleh kosong", 400);
    const lama = semua.find(({ id }) => id === run_id);
    if (lanjutan && !lama) return errorApi("Run tidak ditemukan", 404);
    if (lama && (!lanjutan || keadaan(lama).status !== "selesai")) return errorApi("Run sudah ada atau masih berjalan", 409);
    const run: RunDemo = lama ?? { id: run_id, perintah: pesan.trim(), mulai: 0, riwayat: [], langkahBaru: [], akhir: "selesai", aksi: null, diputuskan: [] };
    simpanRun(kunci, semua, jalankan(run, pesan, produk));
    return Response.json({ status: "berjalan" }, { status: 202 });
  }
  if (metode === "GET" && path === "/api/agen/run") {
    const riwayat = semua.map(ringkasanRun)
      .sort((a, b) => b.dibuat_pada.localeCompare(a.dibuat_pada))
      .slice(0, 50);
    return Response.json(riwayat);
  }
  if (metode === "GET" && path.startsWith("/api/agen/run/")) {
    const id = decodeURIComponent(path.slice("/api/agen/run/".length));
    const run = semua.find((item) => item.id === id);
    return run ? Response.json(keadaan(run)) : errorApi("Run tidak ditemukan", 404);
  }
  const aksi = /^\/api\/aksi\/([^/]+)\/(setujui|tolak)$/.exec(path);
  if (metode === "POST" && aksi) {
    return putuskan(kunci, semua, decodeURIComponent(aksi[1]), aksi[2] === "tolak", typeof body === "string" ? JSON.parse(body) : null);
  }
  return errorApi("Data contoh untuk permintaan ini belum tersedia", 404);
}
