"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import EmblemWarung from "@/components/EmblemWarung";
import Muncul from "@/components/tampilan/Muncul";
import SimulasiWarung3D from "@/components/tampilan/SimulasiWarung3D";
import PerjalananRestok from "@/components/tampilan/PerjalananRestok";
import {
  DemoKasirInteraktif,
  DemoPersetujuan,
  KalkulatorAgen,
} from "@/components/tampilan/InteraktifBeranda";
import {
  IkonAgen,
  IkonAsisten,
  IkonCentang,
  IkonDasbor,
  IkonKasir,
  IkonPanahKanan,
} from "@/components/tampilan/Ikon";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";

const DAFTAR_PERAN = [
  {
    id: "pemilik",
    label: "Pemilik warung",
    judul: "Pantau omzet dan setujui belanja dari satu tempat",
    ringkasan: "Lihat barang yang hampir habis, minta Asisten membandingkan total biaya plus ongkir antar-Agen, lalu ubah jumlah, tolak, atau setujui pesanan.",
    poin: [
      "Dasbor omzet harian, jumlah transaksi, dan daftar stok menipis",
      "Asisten menyusun rencana langkah demi langkah yang transparan",
      "Unggah foto barang sendiri langsung dari HP dan simpan laporan ke PDF",
    ],
    tautan: { href: "/daftar", teks: "Daftar warung baru" },
    Ikon: IkonDasbor,
  },
  {
    id: "kasir",
    label: "Kasir",
    judul: "Catat penjualan tiga barang kurang dari 15 detik",
    ringkasan: "Dirancang untuk layar HP satu tangan. Pilih barang, hitung kembalian otomatis, dan kirim struk digital ke WhatsApp pembeli tanpa printer tambahan.",
    poin: [
      "Filter kategori dan pencarian cepat tanpa mengosongkan keranjang",
      "Tombol nominal cepat tunai dan opsi non-tunai",
      "Struk publik bisa dibuka pembeli kapan saja lewat tautan",
    ],
    tautan: { href: "/kasir", teks: "Buka layar kasir" },
    Ikon: IkonKasir,
  },
  {
    id: "agen",
    label: "Agen penyalur",
    judul: "Perbarui harga grosir dan wilayah kirim tanpa ketik ulang",
    ringkasan: "Atur daftar harga, minimal pesanan, serta ongkir tiap wilayah. Pemilik warung di wilayah Anda otomatis membandingkan penawaran secara adil.",
    poin: [
      "Unggah daftar harga lewat Excel dan periksa pratinjau sebelum disimpan",
      "Perbandingan murni berdasarkan kelengkapan barang dan total biaya",
      "Status verifikasi usaha tampil jelas di profil Agen",
    ],
    tautan: { href: "/daftar/agen", teks: "Daftar sebagai Agen" },
    Ikon: IkonAgen,
  },
  {
    id: "pengelola",
    label: "Pengelola",
    judul: "Jaga mutu katalog bersama dan verifikasi Agen",
    ringkasan: "Memeriksa NIB dan daftar harga Agen baru serta merapikan katalog barang bersama, tanpa pernah bisa mengintip omzet atau transaksi warung.",
    poin: [
      "Verifikasi Agen baru dengan catatan persetujuan atau penolakan",
      "Kelola nama, kategori, dan satuan katalog bersama",
      "Privasi omzet, stok, dan percakapan warung tetap terisolasi penuh",
    ],
    tautan: { href: "/login", teks: "Masuk sebagai pengelola" },
    Ikon: IkonAsisten,
  },
] as const;

function BilahProgresGulir() {
  const { scrollYProgress } = useScroll();
  const skalaX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX: skalaX }}
      className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-aksen"
    />
  );
}

const TAUTAN_NAV = [
  { id: "simulasi", label: "Simulasi 3D" },
  { id: "perjalanan", label: "Alur" },
  { id: "kasir", label: "Kasir" },
  { id: "agen", label: "Banding Agen" },
  { id: "persetujuan", label: "Persetujuan" },
  { id: "peran", label: "Peran" },
] as const;

export default function LandingWarung() {
  const gerak = useBisaAnimasi();
  const [peranAktif, aturPeranAktif] = useState<(typeof DAFTAR_PERAN)[number]["id"]>("pemilik");
  const [bagianAktif, aturBagianAktif] = useState<(typeof TAUTAN_NAV)[number]["id"]>("simulasi");
  const [sudahGulir, aturSudahGulir] = useState(false);
  const [menuHpBuka, aturMenuHpBuka] = useState(false);
  const peran = DAFTAR_PERAN.find((item) => item.id === peranAktif) ?? DAFTAR_PERAN[0];

  useEffect(() => {
    const pantauGulir = () => aturSudahGulir(window.scrollY > 16);
    pantauGulir();
    window.addEventListener("scroll", pantauGulir, { passive: true });
    return () => window.removeEventListener("scroll", pantauGulir);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const elemen = TAUTAN_NAV.map((t) => document.getElementById(t.id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (elemen.length === 0) return;

    const pengamat = new IntersectionObserver(
      (entri) => {
        const terlihat = entri.find((e) => e.isIntersecting);
        if (terlihat?.target.id) {
          aturBagianAktif(terlihat.target.id as (typeof TAUTAN_NAV)[number]["id"]);
        }
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0 },
    );

    elemen.forEach((el) => pengamat.observe(el));
    return () => pengamat.disconnect();
  }, []);

  return (
    <div className="min-h-dvh overflow-x-clip bg-latar font-warung text-tinta">
      {gerak && <BilahProgresGulir />}

      {/* Navigasi atas berlayer kaca gelap + pil aktif pegas */}
      <header
        className={`sticky top-0 z-40 border-b transition-colors duration-200 ${
          sudahGulir
            ? "border-garis bg-latar/88 shadow-[0_12px_32px_-20px_rgb(0_0_0/0.95)] backdrop-blur-md"
            : "border-garis/60 bg-latar/72 backdrop-blur-sm"
        }`}
      >
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <EmblemWarung />
            <a href="#simulasi" className="group min-w-0 focus-visible:rounded-lg">
              <span className="block truncate font-judul text-sm font-extrabold tracking-tight text-tinta transition-colors group-hover:text-aksen sm:text-base">
                Asisten Restok Warung
              </span>
              <span className="hidden text-[11px] font-medium text-redup sm:block">
                Kasir &amp; belanja stok
              </span>
            </a>
          </div>

          <nav
            aria-label="Navigasi beranda"
            className="hidden items-center gap-0.5 rounded-full border border-garis/90 bg-permukaan/90 p-1 shadow-[inset_0_1px_0_rgb(255_255_255/0.04)] lg:flex"
          >
            {TAUTAN_NAV.map((item) => {
              const aktif = bagianAktif === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={aktif ? "location" : undefined}
                  onClick={() => aturBagianAktif(item.id)}
                  className={`relative isolate rounded-full px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                    aktif ? "text-aksen" : "text-redup hover:text-tinta"
                  }`}
                >
                  {aktif && (
                    gerak ? (
                      <motion.span
                        layoutId="nav-beranda-aktif"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        aria-hidden="true"
                        className="absolute inset-0 z-0 rounded-full border border-aksen/25 bg-halus"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 z-0 rounded-full border border-aksen/25 bg-halus"
                      />
                    )
                  )}
                  <span className="relative z-10">{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/login"
              className="hidden min-h-10 items-center justify-center rounded-full border border-garis bg-permukaan/80 px-4 text-xs font-bold text-tinta transition-colors hover:border-aksen/60 hover:bg-halus sm:inline-flex"
            >
              Masuk
            </Link>
            <Link
              href="/daftar"
              className="group inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-aksen px-4 text-xs font-extrabold text-di-aksen transition-transform hover:bg-aksen-gelap active:scale-97 sm:px-4.5"
            >
              Daftar warung
              <IkonPanahKanan className="hidden size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 sm:block" />
            </Link>
            <button
              type="button"
              aria-expanded={menuHpBuka}
              aria-controls="menu-beranda-hp"
              aria-label={menuHpBuka ? "Tutup menu navigasi" : "Buka menu navigasi"}
              onClick={() => aturMenuHpBuka((buka) => !buka)}
              className="grid size-10 cursor-pointer place-items-center rounded-full border border-garis bg-permukaan text-tinta transition-colors hover:border-aksen/60 lg:hidden"
            >
              <svg
                viewBox="0 0 20 20"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                aria-hidden="true"
              >
                {menuHpBuka ? (
                  <path d="M5 5l10 10M15 5 5 15" />
                ) : (
                  <path d="M3.5 6h13M3.5 10h13M3.5 14h9" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Panel menu cepat untuk HP & tablet */}
        <AnimatePresence>
          {menuHpBuka && (
            <motion.div
              id="menu-beranda-hp"
              initial={gerak ? { opacity: 0, y: -8 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={gerak ? { opacity: 0, y: -8 } : undefined}
              transition={{ duration: 0.16 }}
              className="border-t border-garis bg-latar/96 px-4 py-4 backdrop-blur-md lg:hidden"
            >
              <nav aria-label="Navigasi beranda seluler" className="grid grid-cols-2 gap-2">
                {TAUTAN_NAV.map((item) => {
                  const aktif = bagianAktif === item.id;
                  return (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      onClick={() => {
                        aturBagianAktif(item.id);
                        aturMenuHpBuka(false);
                      }}
                      className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors ${
                        aktif
                          ? "border-aksen/45 bg-aksen-muda text-aksen"
                          : "border-garis bg-permukaan text-tinta hover:border-aksen/40"
                      }`}
                    >
                      {item.label}
                    </a>
                  );
                })}
              </nav>
              <div className="mt-3 flex gap-2 border-t border-garis pt-3 sm:hidden">
                <Link
                  href="/login"
                  onClick={() => aturMenuHpBuka(false)}
                  className="tombol-kedua flex-1 text-xs"
                >
                  Masuk
                </Link>
                <Link
                  href="/daftar"
                  onClick={() => aturMenuHpBuka(false)}
                  className="tombol-utama flex-1 text-xs"
                >
                  Daftar warung
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main>
        {/* Bagian 1: Hero editorial + Diorama 3D Gudang Distributor ke Warung */}
        <div className="latar-iso">
        <section id="simulasi" className="mx-auto max-w-7xl px-4 pt-10 pb-16 sm:px-6 sm:pt-14 sm:pb-24 lg:px-8">
          <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.22fr)] lg:gap-12">
            <Muncul gaya="naik" className="space-y-6 lg:pt-4">
              <h1 className="font-judul text-4xl leading-[1.03] font-extrabold tracking-[-0.03em] text-tinta sm:text-5xl xl:text-6xl">
                Kasir cepat untuk warung. Restok beres dengan Asisten.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-redup sm:text-lg">
                Catat penjualan harian langsung dari HP, kirim struk digital lewat WhatsApp, dan biarkan Asisten membandingkan harga plus ongkir antar-Agen sebelum Anda menyetujui belanja stok.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/daftar" className="tombol-utama min-h-12 px-6 text-sm sm:text-base">
                  Daftar warung
                  <IkonPanahKanan className="size-4" />
                </Link>
                <Link href="/login" className="tombol-kedua min-h-12 px-5 text-sm sm:text-base">
                  Masuk akun demo
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-garis pt-5 text-sm text-redup">
                <Link href="/kasir" className="tautan-garis text-aksen">
                  Buka layar kasir
                </Link>
                <Link href="/daftar/agen" className="tautan-garis text-tinta">
                  Daftar sebagai Agen
                </Link>
              </div>

              <dl className="grid grid-cols-2 gap-4 pt-2 sm:grid-cols-3">
                <div className="border-t border-garis pt-3">
                  <dt className="text-xs font-semibold text-redup">Struk digital</dt>
                  <dd className="mt-1 font-judul text-lg font-extrabold text-tinta">Tautan WhatsApp</dd>
                </div>
                <div className="border-t border-garis pt-3">
                  <dt className="text-xs font-semibold text-redup">Perbandingan</dt>
                  <dd className="mt-1 font-judul text-lg font-extrabold text-tinta">Harga + Ongkir</dd>
                </div>
                <div className="col-span-2 border-t border-garis pt-3 sm:col-span-1">
                  <dt className="text-xs font-semibold text-redup">Kendali penuh</dt>
                  <dd className="mt-1 font-judul text-lg font-extrabold text-aksen">Wajib Setujui</dd>
                </div>
              </dl>
            </Muncul>

            <Muncul gaya="skala" tunda={0.06}>
              <SimulasiWarung3D />
            </Muncul>
          </div>
        </section>
        </div>

        {/* Bagian 1b: Perjalanan restok, scroll horizontal berilustrasi garis */}
        <PerjalananRestok />

        {/* Bagian 2: Simulasi Kasir & Struk Digital Langsung */}
        <section id="kasir" aria-labelledby="judul-kasir" className="latar-buku border-t border-garis bg-permukaan py-16 sm:py-24">
          <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
            <Muncul gaya="naik" className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div className="max-w-2xl space-y-2.5">
                <h2 id="judul-kasir" className="font-judul text-3xl leading-tight font-extrabold tracking-tight text-tinta sm:text-4xl">
                  Coba layar kasir dan lihat struk digital terbentuk langsung.
                </h2>
                <p className="text-base leading-relaxed text-redup">
                  Tambah atau kurangi barang di bawah ini. Kembalian tunai dan tautan struk WhatsApp siap dalam hitungan detik tanpa printer kasir.
                </p>
              </div>
              <Link href="/kasir" className="tombol-kedua self-start lg:self-auto">
                Buka layar kasir penuh
                <IkonPanahKanan className="size-4" />
              </Link>
            </Muncul>

            <Muncul gaya="naik" tunda={0.05}>
              <DemoKasirInteraktif />
            </Muncul>
          </div>
        </section>

        {/* Bagian 3: Kalkulator Perbandingan Agen Interaktif */}
        <section id="agen" aria-labelledby="judul-agen" className="latar-titik border-t border-garis bg-latar py-16 sm:py-24">
          <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
            <Muncul gaya="kiri" className="max-w-2xl space-y-2.5">
              <h2 id="judul-agen" className="font-judul text-3xl leading-tight font-extrabold tracking-tight text-tinta sm:text-4xl">
                Bandingkan harga grosir dan ongkir secara transparan.
              </h2>
              <p className="text-base leading-relaxed text-redup">
                Ubah rencana jumlah belanja di kiri. Kode menghitung ulang subtotal barang plus ongkir tiap Agen, lalu mengurutkan pilihan paling hemat di atas.
              </p>
            </Muncul>

            <Muncul gaya="skala" tunda={0.06}>
              <KalkulatorAgen />
            </Muncul>
          </div>
        </section>

        {/* Bagian 4: Gerbang Persetujuan Interaktif */}
        <section id="persetujuan" aria-labelledby="judul-persetujuan" className="latar-buku border-y border-garis bg-permukaan py-16 sm:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16 lg:px-8">
            <Muncul gaya="kiri" className="order-2 lg:order-1">
              <DemoPersetujuan />
            </Muncul>

            <Muncul gaya="kanan" className="order-1 space-y-5 lg:order-2">
              <h2 id="judul-persetujuan" className="font-judul text-3xl leading-tight font-extrabold tracking-tight text-tinta sm:text-4xl">
                Asisten menghitung. Pemilik yang memutuskan.
              </h2>
              <p className="text-base leading-relaxed text-redup">
                Coba klik Ubah jumlah, Tolak, atau Setujui pada kartu draf di samping. Harga, stok, ongkir, dan total pesanan selalu dihitung oleh kode, bukan ditebak model bahasa.
              </p>
              <ul className="space-y-3 border-t border-garis pt-5 text-sm text-tinta">
                <li className="flex items-start gap-3">
                  <span aria-hidden="true" className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-aksen text-di-aksen">
                    <IkonCentang className="size-3.5" />
                  </span>
                  <span>Dua aksi berisiko, kirim pesanan dan ubah harga jual, tidak pernah berjalan otomatis tanpa persetujuan.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span aria-hidden="true" className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-aksen text-di-aksen">
                    <IkonCentang className="size-3.5" />
                  </span>
                  <span>Pemilik bisa mengubah jumlah per barang atau menolak dengan alasan agar Asisten menyusun draf baru.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span aria-hidden="true" className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-aksen text-di-aksen">
                    <IkonCentang className="size-3.5" />
                  </span>
                  <span>Data tiap warung dan Agen terpisah otomatis, aman dipakai banyak warung sekaligus.</span>
                </li>
              </ul>
            </Muncul>
          </div>
        </section>

        {/* Bagian 5: Empat peran dalam satu ruang — tab interaktif pegas */}
        <div className="latar-iso">
        <section id="peran" aria-labelledby="judul-peran" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <Muncul gaya="naik" className="max-w-2xl">
            <h2 id="judul-peran" className="font-judul text-3xl leading-tight font-extrabold tracking-tight text-tinta sm:text-4xl">
              Satu aplikasi untuk empat peran yang jelas batasnya.
            </h2>
            <p className="mt-2.5 text-base text-redup">
              Pilih peran untuk melihat apa yang dikerjakan tiap pihak di dalam aplikasi.
            </p>
          </Muncul>

          <div
            role="tablist"
            aria-label="Peran pengguna"
            className="mt-8 flex flex-wrap gap-2 border-b border-garis pb-4"
          >
            {DAFTAR_PERAN.map(({ id, label, Ikon }) => {
              const aktif = id === peranAktif;
              return (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={aktif}
                  onClick={() => aturPeranAktif(id)}
                  className={`relative isolate inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen ${aktif ? "text-di-aksen" : "text-redup hover:bg-halus hover:text-tinta"}`}
                >
                  {aktif && (
                    gerak ? (
                      <motion.span
                        layoutId="tab-peran-landing"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        aria-hidden="true"
                        className="absolute inset-0 z-0 rounded-xl bg-aksen"
                      />
                    ) : (
                      <span aria-hidden="true" className="absolute inset-0 z-0 rounded-xl bg-aksen" />
                    )
                  )}
                  <Ikon className="relative z-10 size-4" />
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={peran.id}
              role="tabpanel"
              initial={gerak ? { opacity: 0, y: 12 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={gerak ? { opacity: 0, y: -8 } : undefined}
              transition={{ duration: 0.2 }}
              className="kartu mt-6 grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center"
            >
              <div className="space-y-4">
                <div className="grid size-12 place-items-center rounded-2xl bg-aksen-muda text-aksen">
                  <peran.Ikon className="size-6" />
                </div>
                <h3 className="font-judul text-2xl font-extrabold text-tinta sm:text-3xl">
                  {peran.judul}
                </h3>
                <p className="text-sm leading-relaxed text-redup sm:text-base">
                  {peran.ringkasan}
                </p>
                <div className="pt-2">
                  <Link href={peran.tautan.href} className="tombol-utama">
                    {peran.tautan.teks}
                    <IkonPanahKanan className="size-4" />
                  </Link>
                </div>
              </div>

              <ul className="space-y-3 rounded-2xl border border-garis bg-latar p-5">
                {peran.poin.map((teks) => (
                  <li key={teks} className="flex items-start gap-3 text-sm text-tinta">
                    <span aria-hidden="true" className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-halus text-aksen">
                      <IkonCentang className="size-3.5" />
                    </span>
                    <span className="leading-relaxed">{teks}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </section>
        </div>

        {/* Bagian 6: Pita penutup kertas struk hangat (kontras pembalik) */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8">
          <Muncul gaya="skala" className="struk-kertas overflow-hidden p-7 sm:p-12">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl space-y-3">
                <h2 className="font-judul text-3xl leading-tight font-extrabold tracking-tight text-[#1f1d17] sm:text-4xl">
                  Coba langsung alur kasir, foto produk sendiri, sampai persetujuan Asisten.
                </h2>
                <p className="text-sm leading-relaxed text-[#4b4639] sm:text-base">
                  Masuk memakai akun demo untuk melihat dasbor dan Asisten bekerja, atau daftarkan warung baru dalam satu menit.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/login"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-latar px-6 text-sm font-extrabold text-[#fff8e7] transition-transform hover:-translate-y-0.5 hover:bg-zinc-900 active:scale-97 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-latar"
                >
                  Masuk akun demo
                  <IkonPanahKanan className="size-4 text-[#facc15]" />
                </Link>
                <Link
                  href="/daftar"
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#8e836a] bg-transparent px-5 text-sm font-bold text-[#1f1d17] transition-colors hover:bg-latar/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-latar"
                >
                  Daftar warung
                </Link>
              </div>
            </div>
          </Muncul>
        </section>
      </main>

      <footer className="latar-titik border-t border-garis py-8 text-sm text-redup">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <EmblemWarung />
            <div>
              <p className="font-judul font-bold text-tinta">Asisten Restok Warung</p>
              <p className="text-xs text-redup">Versi demo lomba Tech League GDGoC IPB 2026</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-5 text-xs font-semibold sm:text-sm">
            <Link href="/kasir" className="hover:text-tinta">Kasir</Link>
            <Link href="/login" className="hover:text-tinta">Masuk</Link>
            <Link href="/daftar" className="hover:text-tinta">Daftar warung</Link>
            <Link href="/daftar/agen" className="hover:text-tinta">Daftar Agen</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
