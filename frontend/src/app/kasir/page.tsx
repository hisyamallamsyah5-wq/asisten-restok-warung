"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useReducer, useRef, useState } from "react";
import { motion } from "motion/react";
import LembarKeranjang from "@/components/kasir/LembarKeranjang";
import AngkaBergerak from "@/components/tampilan/AngkaBergerak";
import KeadaanKosong from "@/components/tampilan/KeadaanKosong";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";
import { formatRupiah } from "@/lib/format";
import { bacaFotoUntukBarang, inisialProduk } from "@/lib/gambar";
import EmblemWarung from "@/components/EmblemWarung";
import PanggungAdmin from "@/components/admin/PanggungAdmin";
import StatusData from "@/components/admin/StatusData";
import DialogBayar from "@/components/kasir/DialogBayar";
import GridProduk from "@/components/kasir/GridProduk";
import Keranjang from "@/components/kasir/Keranjang";
import Muncul from "@/components/tampilan/Muncul";
import { IkonCari, IkonDasbor, IkonKeluar, IkonKeranjang } from "@/components/tampilan/Ikon";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { api } from "@/lib/api";
import { keranjangAwal, keranjangReducer } from "@/lib/keranjang";
import type { Produk, Sesi } from "@/lib/types";

type Katalog = { produk: Produk[]; error: null } | { produk: null; error: string };

export default function KasirPage() {
  const router = useRouter();
  const gerak = useBisaAnimasi();
  const [kategori, aturKategori] = useState("Semua");
  const [bukaKeranjang, aturBukaKeranjang] = useState(false);
  const barKeranjang = useRef<HTMLButtonElement>(null);
  const panelKeranjang = useRef<HTMLDivElement>(null);
  const [terbang, aturTerbang] = useState<{
    id: number;
    foto: string | null;
    label: string;
    x: number;
    y: number;
    dx: number;
    dy: number;
  } | null>(null);
  const { data: sesi, error: errorSesi, muatUlang: muatSesi } = useDataAdmin<Sesi>("/api/auth/saya");
  const bolehKasir = sesi?.peran === "pemilik" || sesi?.peran === "kasir";
  const [keranjang, ubahKeranjang] = useReducer(keranjangReducer, keranjangAwal);
  const [katalog, aturKatalog] = useState<Katalog | null>(null);
  const [percobaan, aturPercobaan] = useState(0);
  const [cari, aturCari] = useState("");
  const [bukaBayar, aturBukaBayar] = useState(false);
  const [sedangKeluar, aturSedangKeluar] = useState(false);
  const [errorKeluar, aturErrorKeluar] = useState("");

  useEffect(() => {
    if (sesi?.peran === "penyalur") router.replace("/agen");
    if (sesi?.peran === "pengelola") router.replace("/pengelola");
  }, [router, sesi?.peran]);

  useEffect(() => {
    if (!bolehKasir) return;
    const muat = new AbortController();
    api<Produk[]>("/api/produk", { signal: muat.signal, cache: "no-store" })
      .then((produk) => { if (!muat.signal.aborted) aturKatalog({ produk, error: null }); })
      .catch((error: unknown) => {
        if (!muat.signal.aborted) {
          aturKatalog({ produk: null, error: error instanceof Error ? error.message : "Gagal memuat barang" });
        }
      });
    return () => muat.abort();
  }, [bolehKasir, percobaan]);

  async function keluar() {
    if (sedangKeluar) return;
    aturSedangKeluar(true);
    aturErrorKeluar("");
    try {
      await api("/api/auth/logout", { method: "POST" });
      ubahKeranjang({ jenis: "kosongkan" });
      window.location.replace("/login");
    } catch (error) {
      aturErrorKeluar(error instanceof Error ? error.message : "Gagal keluar");
      aturSedangKeluar(false);
    }
  }

  const kategoriBarang = ["Semua", ...new Set(katalog?.produk?.map((item) => item.kategori) ?? [])];
  const jumlahBarang = keranjang.items.reduce((n, item) => n + item.jumlah, 0);

  function tambahProduk(produk: Produk, asal?: DOMRect) {
    const jumlah = keranjang.items.find((item) => item.produk.id === produk.id)?.jumlah ?? 0;
    ubahKeranjang({ jenis: "tambah", produk });
    if (!gerak || !asal || jumlah >= produk.stok) return;
    const panel = panelKeranjang.current?.getBoundingClientRect();
    const tujuan = panel?.width ? panel : barKeranjang.current?.getBoundingClientRect();
    if (tujuan) {
      aturTerbang({
        id: performance.now(),
        foto: bacaFotoUntukBarang(produk.katalog_id, produk.nama, sesi?.warung_id),
        label: inisialProduk(produk.nama),
        x: asal.x + asal.width / 2 - 24,
        y: asal.y + asal.height / 2 - 24,
        dx: tujuan.x + tujuan.width / 2 - asal.x - asal.width / 2,
        dy: tujuan.y + 24 - asal.y - asal.height / 2,
      });
    }
  }

  function bayar() {
    aturBukaKeranjang(false);
    aturBukaBayar(true);
  }

  const daftarProduk = katalog?.produk?.filter(({ nama, kategori: jenis }) =>
    (kategori === "Semua" || jenis === kategori) &&
    nama.toLocaleLowerCase("id-ID").includes(cari.trim().toLocaleLowerCase("id-ID")),
  );

  if (!bolehKasir) {
    return (
      <main className="min-h-dvh bg-latar p-4 font-warung text-tinta sm:p-6">
        <div className="mx-auto max-w-xl">
          <StatusData error={errorSesi} cobaLagi={muatSesi} memuat={sesi ? "Mengalihkan ke halaman akun…" : "Memeriksa sesi kasir…"} />
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-dvh overflow-x-clip bg-latar font-warung text-tinta">
      <header className="sticky top-0 z-20 border-b border-garis bg-permukaan">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <EmblemWarung />
            <div className="min-w-0">
              <span className="block font-judul text-base font-extrabold text-tinta wrap-anywhere sm:text-lg">
                {sesi.nama_warung ?? "Asisten Restok Warung"}
              </span>
              <span className="block text-xs text-redup">Meja kasir harian</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {sesi.demo && (
              <span className="rounded-full bg-aksen-muda px-3 py-1 text-xs font-bold text-aksen">
                Mode demo
              </span>
            )}
            {sesi.peran === "pemilik" && (
              <Link href="/admin" className="tombol-kedua text-xs sm:text-sm">
                <IkonDasbor className="size-4 text-aksen" />
                Dasbor pemilik
              </Link>
            )}
            <button type="button" disabled={sedangKeluar} onClick={keluar} className="tombol-kedua text-xs sm:text-sm">
              <IkonKeluar className="size-4" />
              {sedangKeluar ? "Sedang keluar…" : "Keluar"}
            </button>
          </div>
          {errorKeluar && <p role="alert" className="w-full rounded-xl bg-bahaya-latar p-2.5 text-sm font-semibold text-bahaya">{errorKeluar}</p>}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-5 pb-28 sm:px-6 sm:pt-7 md:pb-8">
        <div className="mb-5">
          <PanggungAdmin
            judul="Kasir"
            deskripsi="Ketuk barang untuk memasukkan ke keranjang, lalu selesaikan pembayaran."
          />
        </div>

        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(19rem,35%)] lg:gap-6">
          <section aria-labelledby="judul-daftar-produk" className="min-w-0 space-y-4">
            <h2 id="judul-daftar-produk" className="font-judul text-lg font-extrabold text-tinta">Daftar barang</h2>
            <div className="kasir-pencarian sticky top-18 z-10 bg-latar py-2">
              <div className="relative">
                <label htmlFor="cari-barang" className="sr-only">Cari barang</label>
                <IkonCari className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-redup" />
                <input
                  id="cari-barang"
                  type="search"
                  value={cari}
                  onChange={(event) => aturCari(event.target.value)}
                  placeholder="Cari barang"
                  className="kolom pl-10"
                />
              </div>
              <div aria-label="Kategori barang" className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {kategoriBarang.map((jenis) => (
                  <button
                    key={jenis}
                    type="button"
                    aria-pressed={kategori === jenis}
                    onClick={() => aturKategori(jenis)}
                    className={`min-h-11 shrink-0 cursor-pointer rounded-xl border px-4 text-xs font-bold transition-colors ${kategori === jenis ? "border-aksen bg-aksen text-di-aksen" : "border-garis bg-permukaan text-redup hover:text-tinta"}`}
                  >
                    {jenis}
                  </button>
                ))}
              </div>
            </div>
            {katalog === null && (
              <div role="status" className="kartu flex items-center gap-2.5 p-4 text-sm font-medium text-redup">
                <span className="titik-ketik flex items-center gap-1 text-aksen"><span /><span /><span /></span>
                Memuat daftar barang…
              </div>
            )}
            {katalog?.error && (
              <div className="kartu border-rose-900/70 bg-bahaya-latar p-4 text-sm text-bahaya">
                <p role="alert" className="font-semibold">{katalog.error}</p>
                <button type="button" onClick={() => { aturKatalog(null); aturPercobaan(percobaan + 1); }} className="tautan-garis mt-1 text-bahaya">
                  Coba lagi
                </button>
              </div>
            )}
            {daftarProduk && (
              daftarProduk.length > 0
                ? <GridProduk produk={daftarProduk} items={keranjang.items} tambah={tambahProduk} />
                : <KeadaanKosong judul={katalog?.produk?.length ? "Barang tidak ditemukan" : "Belum ada barang"}>Coba kata pencarian atau kategori lain.</KeadaanKosong>
            )}
          </section>

          {!bukaKeranjang && (
            <div ref={panelKeranjang} className="hidden md:sticky md:top-20 md:block">
              <Muncul gaya="naik" tunda={0.04}>
                <Keranjang keranjang={keranjang} ubah={ubahKeranjang} bayar={bayar} />
              </Muncul>
            </div>
          )}
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-garis bg-permukaan p-3 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden">
        <button
          ref={barKeranjang}
          type="button"
          onClick={() => aturBukaKeranjang(true)}
          aria-label={`Lihat keranjang, ${jumlahBarang} barang, total ${formatRupiah(keranjang.total)}`}
          className="tombol-utama min-h-14 w-full justify-between px-5"
        >
          <span className="flex items-center gap-3">
            <IkonKeranjang className="size-5" />
            <span key={jumlahBarang} className="letup">{jumlahBarang} barang</span>
          </span>
          <span className="font-judul text-lg tabular-nums">
            <AngkaBergerak nilai={keranjang.total} format={formatRupiah} />
          </span>
        </button>
      </div>

      {bukaKeranjang && (
        <LembarKeranjang tutup={() => { aturBukaKeranjang(false); barKeranjang.current?.focus(); }}>
          <Keranjang keranjang={keranjang} ubah={ubahKeranjang} bayar={bayar} />
        </LembarKeranjang>
      )}

      {terbang && gerak && (
        <motion.div
          key={terbang.id}
          aria-hidden="true"
          className="pointer-events-none fixed z-50 grid size-12 place-items-center overflow-hidden rounded-xl border border-aksen bg-aksen font-judul text-xs font-extrabold text-di-aksen"
          style={{ left: terbang.x, top: terbang.y, transformPerspective: 600 }}
          initial={{ opacity: 1, x: 0, y: 0, scale: 1, rotateY: 0, rotateZ: 0 }}
          animate={{
            x: [0, terbang.dx * 0.45, terbang.dx],
            y: [0, Math.min(0, terbang.dy) - 44, terbang.dy],
            scale: [1, 0.92, 0.35],
            rotateY: [0, 140, 260],
            rotateZ: [0, -14, 16],
            opacity: [1, 1, 0],
          }}
          transition={{ duration: 0.32, times: [0, 0.48, 1], ease: [0.22, 1, 0.36, 1] }}
          onAnimationComplete={() => aturTerbang((lama) => (lama?.id === terbang.id ? null : lama))}
        >
          {terbang.foto ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={terbang.foto} alt="" className="size-full object-cover" />
          ) : (
            terbang.label
          )}
        </motion.div>
      )}

      {bukaBayar && (
        <DialogBayar
          keranjang={keranjang}
          tutup={() => aturBukaBayar(false)}
          selesai={(nomor) => router.replace(`/struk/${encodeURIComponent(nomor)}`)}
        />
      )}
    </div>
  );
}
