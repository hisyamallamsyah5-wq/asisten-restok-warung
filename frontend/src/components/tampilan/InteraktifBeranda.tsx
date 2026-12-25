"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  IkonAgen,
  IkonCentang,
  IkonKasir,
  IkonKurang,
  IkonStruk,
  IkonTambah,
} from "@/components/tampilan/Ikon";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";
import { formatRupiah } from "@/lib/format";

// ---------------------------------------------------------------------------
// 1. Mini Kasir & Struk Digital Interaktif
// ---------------------------------------------------------------------------

interface BarangKasirDemo {
  id: string;
  nama: string;
  satuan: string;
  harga: number;
  kode: string;
}

const BARANG_KASIR_DEMO: BarangKasirDemo[] = [
  { id: "beras", nama: "Beras Medium 5kg", satuan: "karung", harga: 68000, kode: "BM" },
  { id: "minyak", nama: "Minyak Goreng 2L", satuan: "pouch", harga: 36000, kode: "MG" },
  { id: "gula", nama: "Gula Pasir 1kg", satuan: "bungkus", harga: 18000, kode: "GP" },
  { id: "telur", nama: "Telur Ayam 1kg", satuan: "kg", harga: 29000, kode: "TA" },
];

export function DemoKasirInteraktif() {
  const gerak = useBisaAnimasi();
  const [keranjang, aturKeranjang] = useState<Record<string, number>>({
    gula: 2,
    minyak: 1,
  });
  const [metode, aturMetode] = useState<"tunai" | "non_tunai">("tunai");
  const [uangDiterima, aturUangDiterima] = useState<number>(100000);
  const [nomorStruk, aturNomorStruk] = useState<string | null>(null);
  const [tersalin, aturTersalin] = useState(false);

  const itemAktif = useMemo(
    () =>
      BARANG_KASIR_DEMO.filter((b) => (keranjang[b.id] ?? 0) > 0).map((b) => ({
        ...b,
        jumlah: keranjang[b.id] ?? 0,
        subtotal: b.harga * (keranjang[b.id] ?? 0),
      })),
    [keranjang],
  );

  const total = useMemo(
    () => itemAktif.reduce((acc, item) => acc + item.subtotal, 0),
    [itemAktif],
  );
  const kembalian = metode === "tunai" ? Math.max(0, uangDiterima - total) : 0;
  const cukup = total > 0 && (metode === "non_tunai" || uangDiterima >= total);

  function ubahJumlah(id: string, delta: number) {
    aturNomorStruk(null);
    aturTersalin(false);
    aturKeranjang((sebelum) => {
      const baru = Math.max(0, Math.min(9, (sebelum[id] ?? 0) + delta));
      return { ...sebelum, [id]: baru };
    });
  }

  function catatTransaksi() {
    if (!cukup) return;
    const urutan = 104 + itemAktif.reduce((acc, i) => acc + i.jumlah, 0);
    aturNomorStruk(`WRG-2027-${urutan}`);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start">
      {/* Kiri: pemilih barang & bayar */}
      <div className="kartu space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-garis pb-4">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-aksen-muda text-aksen">
              <IkonKasir className="size-4" />
            </span>
            <div>
              <p className="font-judul text-base font-extrabold text-tinta">Simulasi layar kasir</p>
              <p className="text-xs text-redup">Ketuk barang untuk menambah atau mengurangi isi keranjang</p>
            </div>
          </div>
          <span className="rounded-lg border border-garis bg-halus px-2.5 py-1 text-xs font-bold text-tinta tabular-nums">
            {itemAktif.reduce((acc, i) => acc + i.jumlah, 0)} item
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {BARANG_KASIR_DEMO.map((barang) => {
            const jumlah = keranjang[barang.id] ?? 0;
            return (
              <div
                key={barang.id}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                  jumlah > 0 ? "border-aksen/50 bg-aksen-muda/35" : "border-garis bg-latar"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-garis bg-halus font-judul text-xs font-extrabold text-aksen">
                    {barang.kode}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-tinta">{barang.nama}</p>
                    <p className="text-xs font-semibold text-redup tabular-nums">
                      {formatRupiah(barang.harga)} / {barang.satuan}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Kurangi ${barang.nama}`}
                    disabled={jumlah === 0}
                    onClick={() => ubahJumlah(barang.id, -1)}
                    className="grid size-8 cursor-pointer place-items-center rounded-lg border border-garis bg-halus text-tinta transition-colors hover:border-aksen disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <IkonKurang className="size-3.5" />
                  </button>
                  <span className="w-5 text-center text-sm font-extrabold text-tinta tabular-nums">
                    {jumlah}
                  </span>
                  <button
                    type="button"
                    aria-label={`Tambah ${barang.nama}`}
                    onClick={() => ubahJumlah(barang.id, 1)}
                    className="grid size-8 cursor-pointer place-items-center rounded-lg bg-aksen text-di-aksen transition-transform active:scale-95"
                  >
                    <IkonTambah className="size-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Metode bayar + nominal cepat */}
        <div className="space-y-3 border-t border-garis pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label="Metode pembayaran simulasi" className="inline-flex rounded-xl border border-garis bg-latar p-1">
              {(["tunai", "non_tunai"] as const).map((pilihan) => {
                const aktif = metode === pilihan;
                return (
                  <button
                    key={pilihan}
                    type="button"
                    onClick={() => {
                      aturMetode(pilihan);
                      aturNomorStruk(null);
                    }}
                    className={`relative min-h-9 cursor-pointer rounded-lg px-3.5 text-xs font-bold transition-colors ${
                      aktif ? "text-di-aksen" : "text-redup hover:text-tinta"
                    }`}
                  >
                    {aktif && (
                      gerak ? (
                        <motion.span
                          layoutId="metode-kasir-landing"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          aria-hidden="true"
                          className="absolute inset-0 -z-10 rounded-lg bg-aksen"
                        />
                      ) : (
                        <span aria-hidden="true" className="absolute inset-0 -z-10 rounded-lg bg-aksen" />
                      )
                    )}
                    {pilihan === "tunai" ? "Tunai" : "Non-tunai"}
                  </button>
                );
              })}
            </div>

            {metode === "tunai" && (
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { label: "Uang pas", nilai: total },
                  { label: "Rp100.000", nilai: 100000 },
                  { label: "Rp150.000", nilai: 150000 },
                ].map((opsi) => (
                  <button
                    key={opsi.label}
                    type="button"
                    disabled={total === 0}
                    onClick={() => {
                      aturUangDiterima(opsi.nilai);
                      aturNomorStruk(null);
                    }}
                    className={`min-h-9 cursor-pointer rounded-lg border px-2.5 text-xs font-bold transition-colors disabled:opacity-40 ${
                      uangDiterima === opsi.nilai && total > 0
                        ? "border-aksen bg-aksen-muda text-aksen"
                        : "border-garis bg-halus text-tinta hover:border-aksen/50"
                    }`}
                  >
                    {opsi.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div>
              <p className="text-xs text-redup">Total belanja</p>
              <p className="font-judul text-2xl font-extrabold text-aksen tabular-nums">
                {formatRupiah(total)}
              </p>
            </div>
            <button
              type="button"
              disabled={!cukup}
              onClick={catatTransaksi}
              className="tombol-utama min-h-11 px-5 text-sm disabled:cursor-not-allowed disabled:opacity-45"
            >
              <IkonCentang className="size-4" />
              Catat transaksi
            </button>
          </div>
          {metode === "tunai" && total > 0 && uangDiterima < total && (
            <p className="text-xs font-semibold text-bahaya">
              Uang diterima kurang {formatRupiah(total - uangDiterima)}. Tekan Uang pas atau pilih nominal lebih besar.
            </p>
          )}
        </div>
      </div>

      {/* Kanan: pratinjau kertas struk digital hangat */}
      <div className="struk-kertas p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-dashed border-[#8e836a] pb-4">
          <div>
            <p className="font-judul text-base font-extrabold text-[#1f1d17]">Warung Berkah Jaya</p>
            <p className="text-xs text-[#595343]">Pratinjau struk digital pelanggan</p>
          </div>
          <span className="rounded-md bg-[#1f1d17] px-2.5 py-1 font-mono text-[11px] font-bold text-[#facc15]">
            {nomorStruk ?? "DRAF"}
          </span>
        </div>

        <div className="min-h-36 py-4">
          {itemAktif.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#595343]">
              Pilih minimal satu barang di kiri untuk melihat struk langsung terisi.
            </p>
          ) : (
            <ul className="space-y-2 text-xs sm:text-sm">
              {itemAktif.map((item) => (
                <li key={item.id} className="flex items-baseline justify-between gap-2 text-[#1f1d17]">
                  <span>
                    <strong className="font-bold">{item.nama}</strong>{" "}
                    <span className="text-[#595343]">x{item.jumlah}</span>
                  </span>
                  <span className="font-bold tabular-nums">{formatRupiah(item.subtotal)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-1.5 border-t border-dashed border-[#8e836a] pt-3 text-xs sm:text-sm">
          <div className="flex justify-between font-extrabold text-[#1f1d17]">
            <span>Total</span>
            <span className="tabular-nums">{formatRupiah(total)}</span>
          </div>
          <div className="flex justify-between text-[#4b4639]">
            <span>Pembayaran</span>
            <span className="font-semibold">{metode === "tunai" ? "Tunai" : "Non-tunai"}</span>
          </div>
          {metode === "tunai" && (
            <div className="flex justify-between text-[#4b4639]">
              <span>Kembalian</span>
              <span className="font-bold text-[#1f1d17] tabular-nums">{formatRupiah(kembalian)}</span>
            </div>
          )}
        </div>

        <AnimatePresence mode="wait">
          {nomorStruk && (
            <motion.div
              key={nomorStruk}
              initial={gerak ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={gerak ? { opacity: 0, y: -6 } : undefined}
              transition={{ duration: 0.2 }}
              className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#1f1d17] px-3.5 py-2.5 text-xs text-[#fff8e7]"
            >
              <span className="font-semibold">Struk {nomorStruk} siap dikirim ke WhatsApp</span>
              <button
                type="button"
                onClick={() => aturTersalin(true)}
                className="cursor-pointer rounded-lg bg-[#facc15] px-2.5 py-1 text-[11px] font-extrabold text-[#0a0a0c]"
              >
                {tersalin ? "Tautan tersalin" : "Salin tautan"}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Kalkulator Perbandingan Agen Interaktif (urut otomatis dengan layout spring)
// ---------------------------------------------------------------------------

interface AgenKalkulator {
  id: string;
  nama: string;
  wilayah: string;
  ongkir: number;
  harga: Record<"beras" | "minyak" | "gula" | "telur", number>;
}

const DAFTAR_AGEN_KALKULATOR: AgenKalkulator[] = [
  {
    id: "maju",
    nama: "Agen Maju",
    wilayah: "Kecamatan sama",
    ongkir: 20000,
    harga: { beras: 63500, minyak: 33500, gula: 15800, telur: 26500 },
  },
  {
    id: "sentosa",
    nama: "Agen Sentosa",
    wilayah: "Bebas ongkir dekat pasar",
    ongkir: 0,
    harga: { beras: 65000, minyak: 34200, gula: 16200, telur: 27000 },
  },
  {
    id: "berkah",
    nama: "Agen Berkah Grosir",
    wilayah: "Kirim sore hari",
    ongkir: 35000,
    harga: { beras: 62000, minyak: 32800, gula: 15400, telur: 25800 },
  },
];

const BARANG_KALKULATOR = [
  { id: "beras" as const, nama: "Beras 5kg", satuan: "karung" },
  { id: "minyak" as const, nama: "Minyak 2L", satuan: "pouch" },
  { id: "gula" as const, nama: "Gula 1kg", satuan: "bungkus" },
  { id: "telur" as const, nama: "Telur 1kg", satuan: "kg" },
];

export function KalkulatorAgen() {
  const gerak = useBisaAnimasi();
  const [kebutuhan, aturKebutuhan] = useState({
    beras: 4,
    minyak: 6,
    gula: 8,
    telur: 5,
  });

  function ubahKebutuhan(id: keyof typeof kebutuhan, delta: number) {
    aturKebutuhan((sebelum) => ({
      ...sebelum,
      [id]: Math.max(0, Math.min(30, sebelum[id] + delta)),
    }));
  }

  const hasilUrut = useMemo(() => {
    const daftar = DAFTAR_AGEN_KALKULATOR.map((agen) => {
      const subtotal =
        agen.harga.beras * kebutuhan.beras +
        agen.harga.minyak * kebutuhan.minyak +
        agen.harga.gula * kebutuhan.gula +
        agen.harga.telur * kebutuhan.telur;
      const total = subtotal > 0 ? subtotal + agen.ongkir : 0;
      return { ...agen, subtotal, total };
    });
    return daftar.sort((a, b) => a.total - b.total);
  }, [kebutuhan]);

  const termurah = hasilUrut[0];
  const kedua = hasilUrut[1];
  const selisihHemat = termurah && kedua ? Math.max(0, kedua.total - termurah.total) : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
      {/* Kiri: pengatur jumlah belanja */}
      <div className="kartu space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-garis pb-4">
          <div>
            <p className="font-judul text-base font-extrabold text-tinta">Daftar rencana belanja</p>
            <p className="text-xs text-redup">Ubah jumlah untuk melihat urutan Agen berubah otomatis</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => aturKebutuhan({ beras: 2, minyak: 2, gula: 3, telur: 2 })}
            className="min-h-9 cursor-pointer rounded-lg border border-garis bg-halus px-3 text-xs font-bold text-tinta transition-colors hover:border-aksen/60"
          >
            Belanja ringan
          </button>
          <button
            type="button"
            onClick={() => aturKebutuhan({ beras: 4, minyak: 6, gula: 8, telur: 5 })}
            className="min-h-9 cursor-pointer rounded-lg border border-garis bg-halus px-3 text-xs font-bold text-tinta transition-colors hover:border-aksen/60"
          >
            Restok mingguan
          </button>
          <button
            type="button"
            onClick={() => aturKebutuhan({ beras: 15, minyak: 18, gula: 20, telur: 12 })}
            className="min-h-9 cursor-pointer rounded-lg border border-garis bg-halus px-3 text-xs font-bold text-tinta transition-colors hover:border-aksen/60"
          >
            Belanja grosir besar
          </button>
        </div>

        <div className="space-y-3">
          {BARANG_KALKULATOR.map((barang) => (
            <div
              key={barang.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-garis bg-latar px-3.5 py-2.5"
            >
              <div>
                <p className="text-sm font-bold text-tinta">{barang.nama}</p>
                <p className="text-xs text-redup">Satuan {barang.satuan}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={`Kurangi kebutuhan ${barang.nama}`}
                  onClick={() => ubahKebutuhan(barang.id, -1)}
                  className="grid size-8 cursor-pointer place-items-center rounded-lg border border-garis bg-halus text-tinta hover:border-aksen"
                >
                  <IkonKurang className="size-3.5" />
                </button>
                <span className="w-7 text-center text-sm font-extrabold text-tinta tabular-nums">
                  {kebutuhan[barang.id]}
                </span>
                <button
                  type="button"
                  aria-label={`Tambah kebutuhan ${barang.nama}`}
                  onClick={() => ubahKebutuhan(barang.id, 1)}
                  className="grid size-8 cursor-pointer place-items-center rounded-lg bg-aksen text-di-aksen active:scale-95"
                >
                  <IkonTambah className="size-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Kanan: kartu peringkat Agen yang bergeser mulus */}
      <div className="space-y-3">
        {hasilUrut.map((agen, indeks) => {
          const teratas = indeks === 0 && agen.total > 0;
          const Kartu = gerak ? motion.div : "div";
          const propertiGerak = gerak
            ? {
                layout: true,
                transition: { type: "spring" as const, stiffness: 360, damping: 30 },
              }
            : {};

          return (
            <Kartu
              key={agen.id}
              {...propertiGerak}
              className={`kartu p-5 transition-colors ${
                teratas ? "border-aksen/60 bg-permukaan" : "border-garis bg-latar"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                        teratas
                          ? "bg-aksen text-di-aksen"
                          : "border border-garis bg-halus text-redup"
                      }`}
                    >
                      {teratas ? "Paling hemat" : `Peringkat ${indeks + 1}`}
                    </span>
                    <p className="font-judul text-lg font-extrabold text-tinta">{agen.nama}</p>
                  </div>
                  <p className="flex items-center gap-1.5 text-xs text-redup">
                    <IkonAgen className="size-3.5 text-aksen" />
                    {agen.wilayah}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xs text-redup">Total + ongkir</p>
                  <p className={`font-judul text-xl font-extrabold tabular-nums ${teratas ? "text-aksen" : "text-tinta"}`}>
                    {formatRupiah(agen.total)}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-garis pt-3 text-xs text-redup">
                <span className="tabular-nums">
                  Barang {formatRupiah(agen.subtotal)} + Ongkir {formatRupiah(agen.ongkir)}
                </span>
                {teratas && selisihHemat > 0 && (
                  <span className="font-bold text-aksen tabular-nums">
                    Hemat {formatRupiah(selisihHemat)} dibanding opsi kedua
                  </span>
                )}
              </div>
            </Kartu>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Sandbox Gerbang Persetujuan Interaktif
// ---------------------------------------------------------------------------

interface BarisPersetujuan {
  id: string;
  nama: string;
  satuan: string;
  harga: number;
  jumlah: number;
}

const DRAF_AWAL_PERSETUJUAN: BarisPersetujuan[] = [
  { id: "beras", nama: "Beras Medium", satuan: "kg", harga: 13000, jumlah: 10 },
  { id: "minyak", nama: "Minyak Goreng", satuan: "liter", harga: 18000, jumlah: 24 },
  { id: "gula", nama: "Gula Pasir", satuan: "kg", harga: 15500, jumlah: 18 },
];

const ONGKIR_DRAF = 20000;
const BUDGET_DRAF = 1000000;

export function DemoPersetujuan() {
  const gerak = useBisaAnimasi();
  const [baris, aturBaris] = useState<BarisPersetujuan[]>(DRAF_AWAL_PERSETUJUAN);
  const [sedangUbah, aturSedangUbah] = useState(false);
  const [status, aturStatus] = useState<"menunggu" | "menolak" | "ditolak" | "disetujui">("menunggu");
  const [alasanTolak, aturAlasanTolak] = useState("Budget minggu ini ingin dihemat");

  const subtotal = useMemo(
    () => baris.reduce((acc, item) => acc + item.harga * item.jumlah, 0),
    [baris],
  );
  const total = subtotal + ONGKIR_DRAF;
  const sisaBudget = BUDGET_DRAF - total;

  function ubahJumlahBaris(id: string, delta: number) {
    aturBaris((sebelum) =>
      sebelum.map((item) =>
        item.id === id ? { ...item, jumlah: Math.max(1, Math.min(50, item.jumlah + delta)) } : item,
      ),
    );
  }

  function ulangiDraf() {
    aturBaris(DRAF_AWAL_PERSETUJUAN);
    aturSedangUbah(false);
    aturStatus("menunggu");
  }

  return (
    <div className="kartu overflow-hidden border-aksen/45 bg-latar">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-garis bg-halus px-5 py-3.5">
        <div className="flex items-center gap-2">
          <IkonStruk className="size-4 text-aksen" />
          <span className="font-judul text-sm font-extrabold text-tinta">Draf pesanan stok</span>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
            status === "disetujui"
              ? "bg-aksen text-di-aksen"
              : status === "ditolak"
                ? "border border-rose-900/70 bg-bahaya-latar text-bahaya"
                : "bg-aksen text-di-aksen"
          }`}
        >
          {status === "disetujui"
            ? "Disetujui pemilik"
            : status === "ditolak"
              ? "Ditolak untuk revisi"
              : "Menunggu persetujuan"}
        </span>
      </div>

      <div className="space-y-4 p-5 text-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-garis pb-3">
          <div>
            <p className="text-xs text-redup">Agen termurah &amp; lengkap</p>
            <p className="font-judul text-lg font-extrabold text-tinta">Agen Maju</p>
          </div>
          <div className="text-right">
            <p className="font-judul text-xl font-extrabold text-aksen tabular-nums">
              {formatRupiah(total)}
            </p>
            <p className={`text-xs font-semibold tabular-nums ${sisaBudget < 0 ? "text-bahaya" : "text-redup"}`}>
              {sisaBudget >= 0
                ? `Sisa budget ${formatRupiah(sisaBudget)}`
                : `Melebihi budget ${formatRupiah(Math.abs(sisaBudget))}`}
            </p>
          </div>
        </div>

        <ul className="space-y-2.5 text-xs sm:text-sm">
          {baris.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-2">
              <span className="text-tinta">
                {item.nama} ({item.jumlah} {item.satuan})
              </span>
              <div className="flex items-center gap-2">
                {sedangUbah && status === "menunggu" && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Kurangi draf ${item.nama}`}
                      onClick={() => ubahJumlahBaris(item.id, -2)}
                      className="grid size-7 cursor-pointer place-items-center rounded-md border border-garis bg-halus text-tinta hover:border-aksen"
                    >
                      <IkonKurang className="size-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Tambah draf ${item.nama}`}
                      onClick={() => ubahJumlahBaris(item.id, 2)}
                      className="grid size-7 cursor-pointer place-items-center rounded-md bg-aksen text-di-aksen"
                    >
                      <IkonTambah className="size-3" />
                    </button>
                  </div>
                )}
                <span className="min-w-20 text-right font-semibold text-redup tabular-nums">
                  {formatRupiah(item.harga * item.jumlah)}
                </span>
              </div>
            </li>
          ))}
          <li className="flex items-center justify-between gap-2 border-t border-dashed border-garis pt-2.5">
            <span className="text-redup">Ongkir wilayah warung</span>
            <span className="font-semibold text-tinta tabular-nums">{formatRupiah(ONGKIR_DRAF)}</span>
          </li>
        </ul>

        <AnimatePresence mode="wait">
          {status === "menolak" && (
            <motion.div
              key="form-tolak"
              initial={gerak ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={gerak ? { opacity: 0, y: -6 } : undefined}
              transition={{ duration: 0.18 }}
              className="space-y-2.5 rounded-xl border border-rose-900/60 bg-bahaya-latar/60 p-3.5"
            >
              <p className="text-xs font-bold text-tinta">Pilih alasan penolakan untuk Asisten:</p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Budget minggu ini ingin dihemat",
                  "Kurangi jumlah Minyak Goreng",
                  "Bandingkan ulang dengan Agen lain",
                ].map((opsi) => (
                  <button
                    key={opsi}
                    type="button"
                    onClick={() => aturAlasanTolak(opsi)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      alasanTolak === opsi
                        ? "border-aksen bg-aksen text-di-aksen"
                        : "border-garis bg-latar text-tinta"
                    }`}
                  >
                    {opsi}
                  </button>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => aturStatus("menunggu")}
                  className="tombol-kedua min-h-9 px-3 text-xs"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => aturStatus("ditolak")}
                  className="inline-flex min-h-9 cursor-pointer items-center rounded-xl border border-rose-900/70 bg-bahaya-latar px-3.5 text-xs font-bold text-bahaya"
                >
                  Kirim alasan penolakan
                </button>
              </div>
            </motion.div>
          )}

          {status === "ditolak" && (
            <motion.div
              key="hasil-tolak"
              initial={gerak ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-garis bg-halus p-3.5 text-xs"
            >
              <p className="text-tinta">
                Draf ditolak dengan catatan: <strong>{alasanTolak}</strong>. Tidak ada pesanan yang dikirim ke Agen.
              </p>
              <button type="button" onClick={ulangiDraf} className="tombol-kedua min-h-9 px-3 text-xs">
                Coba lagi
              </button>
            </motion.div>
          )}

          {status === "disetujui" && (
            <motion.div
              key="hasil-setuju"
              initial={gerak ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-aksen/50 bg-aksen-muda p-3.5 text-xs"
            >
              <p className="font-semibold text-tinta">
                Pesanan senilai {formatRupiah(total)} disetujui pemilik dan diteruskan ke Agen Maju.
              </p>
              <button type="button" onClick={ulangiDraf} className="tombol-kedua min-h-9 px-3 text-xs">
                Ulangi simulasi
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {status === "menunggu" && (
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => aturStatus("menolak")}
              className="inline-flex min-h-10 cursor-pointer items-center rounded-xl border border-rose-900/70 bg-bahaya-latar px-3.5 text-xs font-bold text-bahaya transition-colors hover:bg-rose-950/60"
            >
              Tolak
            </button>
            <button
              type="button"
              onClick={() => aturSedangUbah((v) => !v)}
              className={`inline-flex min-h-10 cursor-pointer items-center rounded-xl border px-3.5 text-xs font-bold transition-colors ${
                sedangUbah
                  ? "border-aksen bg-aksen-muda text-aksen"
                  : "border-garis bg-halus text-tinta hover:border-aksen/50"
              }`}
            >
              {sedangUbah ? "Selesai ubah" : "Ubah jumlah"}
            </button>
            <button
              type="button"
              onClick={() => aturStatus("disetujui")}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-aksen px-4 text-xs font-extrabold text-di-aksen transition-transform active:scale-97"
            >
              <IkonCentang className="size-3.5" />
              Setujui draf
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
