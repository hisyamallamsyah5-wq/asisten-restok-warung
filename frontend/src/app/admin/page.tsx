"use client";

import Link from "next/link";
import GambarProduk from "@/components/tampilan/GambarProduk";
import StatusData from "@/components/admin/StatusData";
import LangkahAwalWarung from "@/components/admin/LangkahAwalWarung";
import AngkaBergerak from "@/components/tampilan/AngkaBergerak";
import Muncul from "@/components/tampilan/Muncul";
import { IkonAsisten, IkonKasir, IkonPanahKanan, IkonProduk } from "@/components/tampilan/Ikon";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { formatRupiah } from "@/lib/format";
import type { Produk } from "@/lib/types";

type Ringkasan = {
  omzet_hari_ini: number;
  jumlah_transaksi_hari_ini: number;
  stok_menipis: Produk[];
  aksi_menunggu: number;
};

export default function DasborPage() {
  const { data, error, muatUlang } = useDataAdmin<Ringkasan>("/api/dasbor");
  const { data: produk } = useDataAdmin<Produk[]>("/api/produk");

  return (
    <main className="space-y-6">
      <Muncul as="header" gaya="naik" className="flex flex-wrap items-end justify-between gap-4 border-b border-garis pb-5">
        <div>
          <h1 className="font-judul text-3xl font-extrabold tracking-tight text-tinta sm:text-4xl">Dasbor</h1>
          <p className="mt-1 text-sm text-redup">
            Pantau omzet hari ini, stok yang menipis, dan draf belanja dari Asisten.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/asisten" className="tombol-utama">
            <IkonAsisten className="size-4" />
            Buka Asisten
          </Link>
          <Link href="/kasir" className="tombol-kedua">
            <IkonKasir className="size-4 text-aksen" />
            Buka kasir
          </Link>
        </div>
      </Muncul>

      {produk?.length === 0 && <LangkahAwalWarung />}

      {data === null ? (
        <StatusData error={error} cobaLagi={muatUlang} memuat="Memuat dasbor…" />
      ) : (
        <>
          <Muncul as="dl" daftar className="grid gap-4 sm:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
            <Muncul as="div" anak gaya="naik" className="relative overflow-hidden rounded-3xl bg-aksen p-6 text-latar sm:min-h-52 sm:p-8">
              <dt className="text-sm font-bold text-latar/80">Omzet hari ini</dt>
              <dd className="mt-4 font-judul text-4xl font-extrabold break-words text-latar tabular-nums sm:text-5xl xl:text-6xl">
                <AngkaBergerak nilai={data.omzet_hari_ini} format={formatRupiah} />
              </dd>
            </Muncul>
            <Muncul as="div" anak gaya="naik" className="kartu flex flex-col justify-center p-6 text-tinta sm:p-8">
              <dt className="text-sm font-semibold text-redup">Transaksi hari ini</dt>
              <dd className="mt-2 font-judul text-3xl font-extrabold text-tinta tabular-nums sm:text-4xl">
                <AngkaBergerak nilai={data.jumlah_transaksi_hari_ini} />
              </dd>
            </Muncul>
          </Muncul>

          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,34%)]">
            <Muncul as="section" gaya="kiri" aria-labelledby="judul-stok" className="kartu order-2 p-5 sm:p-6 lg:order-1">
              <div className="flex flex-wrap items-center justify-between gap-x-3">
                <div className="flex items-center gap-2.5">
                  <span aria-hidden="true" className="grid size-9 place-items-center rounded-xl bg-halus text-aksen">
                    <IkonProduk className="size-4.5" />
                  </span>
                  <h2 id="judul-stok" className="font-judul text-lg font-extrabold text-tinta sm:text-xl">Stok menipis</h2>
                </div>
                <Link href="/admin/produk" className="tautan-garis text-sm text-aksen">
                  Kelola produk
                </Link>
              </div>
              {data.stok_menipis.length === 0 ? (
                <p className="mt-4 rounded-xl bg-halus p-4 text-sm text-redup">
                  {produk?.length === 0 ? "Belum ada produk untuk dipantau." : "Semua stok memenuhi batas minimum."}
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-garis">
                  {data.stok_menipis.map(({ id, katalog_id, nama, kategori, stok, stok_minimum, satuan }) => (
                    <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                      <GambarProduk kunci={katalog_id} nama={nama} kategori={kategori} ukuran={48} className="rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-tinta">{nama}</p>
                        <p className="text-xs text-redup">Minimum {stok_minimum} {satuan}</p>
                        <meter aria-label={`Stok ${nama} terhadap minimum`} min={0} max={Math.max(1, stok_minimum)}
                          value={stok} className="level-stok mt-2 block w-full" />
                      </div>
                      <span className={`rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums ${stok === 0 ? "bg-bahaya-latar text-bahaya" : "bg-aksen-muda text-aksen"}`}>
                        {stok === 0 ? "Stok habis" : `Tersisa ${stok} ${satuan}`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Muncul>

            <Muncul gaya="kanan" tunda={0.05} className="order-1 lg:order-2">
              <Link
                href="/admin/asisten"
                className="group block rounded-2xl border border-aksen/60 bg-aksen-muda p-5 text-tinta transition-transform hover:-translate-y-0.5 hover:border-aksen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen sm:p-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="grid size-10 place-items-center rounded-xl bg-aksen text-di-aksen">
                    <IkonAsisten className="size-5" />
                  </span>
                  <IkonPanahKanan className="size-5 text-aksen transition-transform group-hover:translate-x-1" />
                </div>
                <h2 className="mt-4 font-judul text-lg font-extrabold text-tinta">Menunggu persetujuan</h2>
                <p className="mt-1.5 font-judul text-4xl font-extrabold text-aksen tabular-nums">
                  <AngkaBergerak nilai={data.aksi_menunggu} />
                </p>
                <p className="mt-3 text-sm font-bold text-tinta">
                  Buka Asisten
                </p>
              </Link>
            </Muncul>
          </div>
        </>
      )}
    </main>
  );
}
