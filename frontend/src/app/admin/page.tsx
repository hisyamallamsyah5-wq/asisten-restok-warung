"use client";

import Link from "next/link";
import StatusData from "@/components/admin/StatusData";
import LangkahAwalWarung from "@/components/admin/LangkahAwalWarung";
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
    <main className="space-y-5">
      <h1 className="font-judul text-3xl font-bold tracking-tight text-blue-950 sm:text-4xl">Dasbor</h1>
      {produk?.length === 0 && <LangkahAwalWarung />}
      {data === null ? <StatusData error={error} cobaLagi={muatUlang} memuat="Memuat dasbor…" /> : (
        <>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-blue-950 p-5 text-white shadow-sm sm:p-6">
              <dt className="text-sm font-semibold text-blue-100">Omzet hari ini</dt>
              <dd className="mt-2 font-judul text-3xl font-bold break-words tabular-nums sm:text-4xl">{formatRupiah(data.omzet_hari_ini)}</dd>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-5 text-blue-950 shadow-sm sm:p-6">
              <dt className="text-sm font-semibold text-slate-700">Transaksi hari ini</dt>
              <dd className="mt-2 font-judul text-3xl font-bold tabular-nums sm:text-4xl">{data.jumlah_transaksi_hari_ini}</dd>
            </div>
          </dl>

          <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(16rem,34%)]">
            <section aria-labelledby="judul-stok" className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-x-3">
                <h2 id="judul-stok" className="font-judul text-xl font-bold text-blue-950">Stok menipis</h2>
                <Link href="/admin/produk" className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-blue-900 underline underline-offset-4 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
                  Kelola produk
                </Link>
              </div>
              {data.stok_menipis.length === 0 ? (
                <p className="mt-3 rounded-xl bg-blue-50 p-4 text-sm text-slate-700">{produk?.length === 0 ? "Belum ada produk untuk dipantau." : "Semua stok memenuhi batas minimum."}</p>
              ) : (
                <ul className="mt-2 divide-y divide-stone-200">
                  {data.stok_menipis.map(({ id, nama, stok, stok_minimum, satuan }) => (
                    <li key={id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <p className="font-semibold text-slate-950">{nama}</p>
                        <p className="text-sm text-slate-600">Minimum {stok_minimum} {satuan}</p>
                      </div>
                      <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-sm font-semibold text-amber-950 tabular-nums">
                        {stok === 0 ? "Stok habis" : `Tersisa ${stok} ${satuan}`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <Link href="/admin/asisten" className="block rounded-2xl border border-blue-200 bg-blue-50 p-5 text-blue-950 shadow-sm hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
              <h2 className="font-judul text-xl font-bold">Menunggu persetujuan</h2>
              <p className="mt-2 font-judul text-3xl font-bold tabular-nums">{data.aksi_menunggu}</p>
              <p className="mt-2 text-sm font-semibold underline underline-offset-4">Buka Asisten</p>
            </Link>
          </div>
        </>
      )}
    </main>
  );
}
