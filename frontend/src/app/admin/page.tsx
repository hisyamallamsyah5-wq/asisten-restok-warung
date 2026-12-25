"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useContext } from "react";
import GambarProduk from "@/components/tampilan/GambarProduk";
import KartuMiring3D from "@/components/tampilan/KartuMiring3D";
import PanggungAdmin from "@/components/admin/PanggungAdmin";
import StatusData from "@/components/admin/StatusData";
import LangkahAwalWarung from "@/components/admin/LangkahAwalWarung";
import AngkaBergerak from "@/components/tampilan/AngkaBergerak";
import Muncul from "@/components/tampilan/Muncul";
import { KonteksSesi } from "@/components/PembatasPeran";
import {
  IkonAgen,
  IkonAsisten,
  IkonKasir,
  IkonLaporan,
  IkonPanahKanan,
  IkonProduk,
  IkonRiwayat,
} from "@/components/tampilan/Ikon";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { formatRupiah } from "@/lib/format";
import type { Produk } from "@/lib/types";

type Ringkasan = {
  omzet_hari_ini: number;
  jumlah_transaksi_hari_ini: number;
  stok_menipis: Produk[];
  aksi_menunggu: number;
};

const RakWarung3D = dynamic(() => import("@/components/tampilan/RakWarung3D"), {
  ssr: false,
  loading: () => (
    <div
      aria-hidden="true"
      className="kartu min-h-[360px] bg-permukaan p-5"
    />
  ),
});

const PINTASAN = [
  { href: "/admin/produk", label: "Produk & foto", ket: "Atur harga dan stok", Ikon: IkonProduk },
  { href: "/admin/agen", label: "Daftar Agen", ket: "Cek penyalur wilayah", Ikon: IkonAgen },
  { href: "/admin/laporan", label: "Laporan", ket: "Ringkasan & cetak PDF", Ikon: IkonLaporan },
  { href: "/admin/pengguna", label: "Akun kasir", ket: "Kelola akses kasir", Ikon: IkonKasir },
] as const;

export default function DasborPage() {
  const sesi = useContext(KonteksSesi);
  const { data, error, muatUlang } = useDataAdmin<Ringkasan>("/api/dasbor");
  const { data: produk } = useDataAdmin<Produk[]>("/api/produk");

  const rataRata =
    data && data.jumlah_transaksi_hari_ini > 0
      ? Math.round(data.omzet_hari_ini / data.jumlah_transaksi_hari_ini)
      : 0;
  const jumlahHabis = data ? data.stok_menipis.filter((item) => item.stok === 0).length : 0;
  const stokUrut = data
    ? [...data.stok_menipis].sort((a, b) => a.stok - b.stok)
    : [];

  return (
    <main className="space-y-6">
      {/* Header dasbor pemilik */}
      <PanggungAdmin
        labelAtas={sesi?.nama_warung}
        judul="Dasbor"
        deskripsi="Pantau omzet hari ini, stok yang menipis, dan draf belanja dari Asisten."
        aksi={
          <>
            <Link href="/admin/asisten" className="tombol-utama">
              <IkonAsisten className="size-4" />
              Buka Asisten
            </Link>
            <Link href="/kasir" className="tombol-kedua">
              <IkonKasir className="size-4 text-aksen" />
              Buka kasir
            </Link>
          </>
        }
      />

      {produk?.length === 0 && <LangkahAwalWarung />}

      {data === null ? (
        <StatusData error={error} cobaLagi={muatUlang} memuat="Memuat dasbor…" />
      ) : (
        <>
          {/* Baris KPI utama (asimetris: omzet dominan + transaksi + status stok) */}
          <Muncul as="dl" daftar className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
            {/* KPI 1: Omzet hari ini */}
            <KartuMiring3D className="sm:col-span-2 lg:col-span-6">
              <Muncul
                as="div"
                anak
                gaya="naik"
                className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl bg-aksen p-6 text-di-aksen sm:min-h-48 sm:p-7"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(30deg, rgb(10 10 12 / 0.25) 0 1px, transparent 1px 36px), repeating-linear-gradient(150deg, rgb(10 10 12 / 0.25) 0 1px, transparent 1px 36px)",
                  }}
                />
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <dt className="text-sm font-extrabold text-di-aksen/80">Omzet hari ini</dt>
                  <span className="rounded-full bg-di-aksen/12 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-di-aksen">
                    Kasir aktif
                  </span>
                </div>
                <dd className="relative z-10 mt-4 font-judul text-4xl font-extrabold break-words text-di-aksen tabular-nums sm:text-5xl">
                  <AngkaBergerak nilai={data.omzet_hari_ini} format={formatRupiah} />
                </dd>
                <p className="relative z-10 mt-4 border-t border-di-aksen/15 pt-3 text-xs font-bold text-di-aksen/80 tabular-nums">
                  {data.jumlah_transaksi_hari_ini > 0
                    ? `Rata-rata ${formatRupiah(rataRata)} per transaksi`
                    : "Belum ada penjualan tercatat hari ini"}
                </p>
              </Muncul>
            </KartuMiring3D>

            {/* KPI 2: Transaksi hari ini */}
            <KartuMiring3D className="lg:col-span-3">
              <Muncul
                as="div"
                anak
                gaya="naik"
                className="kartu flex h-full flex-col justify-between p-6 text-tinta"
              >
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-sm font-bold text-redup">Transaksi hari ini</dt>
                  <span aria-hidden="true" className="grid size-8 place-items-center rounded-xl bg-halus text-aksen">
                    <IkonRiwayat className="size-4" />
                  </span>
                </div>
                <dd className="mt-3 font-judul text-4xl font-extrabold text-tinta tabular-nums">
                  <AngkaBergerak nilai={data.jumlah_transaksi_hari_ini} />
                </dd>
                <Link
                  href="/admin/riwayat"
                  className="tautan-garis mt-4 inline-flex items-center gap-1.5 self-start text-xs font-bold text-aksen"
                >
                  Lihat riwayat
                  <IkonPanahKanan className="size-3.5" />
                </Link>
              </Muncul>
            </KartuMiring3D>

            {/* KPI 3: Status stok */}
            <KartuMiring3D className="lg:col-span-3">
              <Muncul
                as="div"
                anak
                gaya="naik"
                className="kartu flex h-full flex-col justify-between p-6 text-tinta"
              >
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-sm font-bold text-redup">Perlu restok</dt>
                  <span aria-hidden="true" className="grid size-8 place-items-center rounded-xl bg-halus text-aksen">
                    <IkonProduk className="size-4" />
                  </span>
                </div>
                <dd
                  className={`mt-3 font-judul text-4xl font-extrabold tabular-nums ${
                    jumlahHabis > 0
                      ? "text-bahaya"
                      : data.stok_menipis.length > 0
                        ? "text-aksen"
                        : "text-sukses"
                  }`}
                >
                  <AngkaBergerak nilai={data.stok_menipis.length} />
                </dd>
                <p className="mt-4 text-xs font-medium text-redup tabular-nums">
                  {jumlahHabis > 0
                    ? `${jumlahHabis} barang habis di rak`
                    : produk
                      ? `Dari ${produk.length} produk terdaftar`
                      : "Pantau batas minimum rak"}
                </p>
              </Muncul>
            </KartuMiring3D>
          </Muncul>

          {/* Area kerja utama: daftar stok menipis + rak 3D & kolom persetujuan + pintasan */}
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(18.5rem,0.95fr)]">
            {/* Kiri: Daftar stok menipis + Rak Warung 3D */}
            <div className="order-2 space-y-5 lg:order-1">
              <Muncul
                as="section"
                gaya="naik"
                aria-labelledby="judul-stok"
                className="kartu overflow-hidden"
              >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-garis bg-halus/50 px-5 py-4 sm:px-6">
                <div className="flex items-center gap-2.5">
                  <span aria-hidden="true" className="grid size-9 place-items-center rounded-xl bg-latar text-aksen">
                    <IkonProduk className="size-4.5" />
                  </span>
                  <div>
                    <h2 id="judul-stok" className="font-judul text-lg font-extrabold text-tinta sm:text-xl">
                      Stok menipis
                    </h2>
                    <p className="text-xs text-redup">Diurutkan dari stok paling sedikit</p>
                  </div>
                </div>
                <Link href="/admin/produk" className="tautan-garis text-xs font-bold text-aksen sm:text-sm">
                  Kelola produk
                </Link>
              </div>

              <div className="p-5 sm:p-6">
                {stokUrut.length === 0 ? (
                  <p className="rounded-xl border border-garis bg-latar p-5 text-sm text-redup">
                    {produk?.length === 0
                      ? "Belum ada produk untuk dipantau."
                      : "Semua stok memenuhi batas minimum."}
                  </p>
                ) : (
                  <ul className="divide-y divide-garis">
                    {stokUrut.map(({ id, katalog_id, nama, kategori, stok, stok_minimum, satuan }) => (
                      <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                        <GambarProduk kunci={katalog_id} nama={nama} kategori={kategori} ukuran={48} className="rounded-xl" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p className="truncate font-bold text-tinta">{nama}</p>
                            <span
                              className={`shrink-0 rounded-lg px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                                stok === 0 ? "bg-bahaya-latar text-bahaya" : "bg-aksen-muda text-aksen"
                              }`}
                            >
                              {stok === 0 ? "Stok habis" : `Tersisa ${stok} ${satuan}`}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-redup">
                            {kategori} · Minimum {stok_minimum} {satuan}
                          </p>
                          <meter
                            aria-label={`Stok ${nama} terhadap minimum`}
                            min={0}
                            max={Math.max(1, stok_minimum)}
                            value={stok}
                            className="level-stok mt-2 block w-full"
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Muncul>

              <RakWarung3D produk={produk ?? data.stok_menipis} />
            </div>

            {/* Kanan: Kartu persetujuan Asisten + pintasan cepat */}
            <div className="order-1 space-y-4 lg:order-2">
              <Muncul gaya="naik" tunda={0.05}>
                <Link
                  href="/admin/asisten"
                  className="latar-iso group relative block overflow-hidden rounded-2xl border border-aksen/60 bg-[#12100a] p-6 text-tinta transition-transform hover:-translate-y-0.5 hover:border-aksen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="grid size-11 place-items-center rounded-xl bg-aksen text-di-aksen">
                      <IkonAsisten className="size-5" />
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-aksen/35 bg-aksen-muda px-2.5 py-1 text-[11px] font-extrabold text-aksen">
                      Gerbang persetujuan
                    </span>
                  </div>

                  <h2 className="mt-5 font-judul text-lg font-extrabold text-tinta">
                    Menunggu persetujuan
                  </h2>
                  <p className="mt-1 font-judul text-5xl font-extrabold text-aksen tabular-nums">
                    <AngkaBergerak nilai={data.aksi_menunggu} />
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-redup">
                    {data.aksi_menunggu > 0
                      ? "Periksa rincian harga, ongkir, atau ubah jumlah sebelum pesanan dikirim."
                      : "Belum ada draf menunggu. Minta Asisten menyusun rencana belanja kapan saja."}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-garis pt-4 text-sm font-extrabold text-tinta">
                    <span>Buka Asisten</span>
                    <IkonPanahKanan className="size-4 text-aksen transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              </Muncul>

              <Muncul as="section" gaya="naik" tunda={0.08} aria-labelledby="judul-pintasan" className="kartu p-5">
                <h2 id="judul-pintasan" className="font-judul text-sm font-extrabold tracking-tight text-tinta">
                  Pintasan cepat
                </h2>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {PINTASAN.map(({ href, label, ket, Ikon }) => (
                    <Link
                      key={href}
                      href={href}
                      className="group flex flex-col justify-between gap-2 rounded-xl border border-garis bg-latar p-3.5 transition-colors hover:border-aksen/55 hover:bg-halus"
                    >
                      <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg bg-halus text-aksen transition-colors group-hover:bg-aksen group-hover:text-di-aksen">
                        <Ikon className="size-4" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-tinta">{label}</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-redup">{ket}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </Muncul>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
