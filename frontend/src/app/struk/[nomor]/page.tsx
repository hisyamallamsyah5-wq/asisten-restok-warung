"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api, ErrorApi } from "@/lib/api";
import { formatRupiah, formatTanggalWIB } from "@/lib/format";
import { linkWhatsAppStruk } from "@/lib/keranjang";
import type { StrukLengkap } from "@/lib/types";

type HasilStruk = { struk: StrukLengkap; asal: string } | { error: string; tidakDitemukan: boolean };

const gayaKembali = "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-blue-200 bg-white px-4 py-2 text-sm font-bold text-blue-900 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";

export default function StrukPage() {
  return (
    <main className="min-h-dvh bg-krem px-4 py-6 font-warung text-slate-950 sm:py-10">
      <div className="mx-auto max-w-xl">
        <Suspense fallback={<p role="status" className="rounded-2xl bg-white p-5">Memuat struk…</p>}>
          <StrukSesuaiNomor />
        </Suspense>
      </div>
    </main>
  );
}

function StrukSesuaiNomor() {
  const { nomor } = useParams<{ nomor: string }>();
  return <IsiStruk key={nomor} nomor={nomor} />;
}

function IsiStruk({ nomor }: { nomor: string }) {
  const [hasil, aturHasil] = useState<HasilStruk | null>(null);
  const [percobaan, aturPercobaan] = useState(0);

  useEffect(() => {
    const muat = new AbortController();
    api<StrukLengkap>(`/api/struk/${encodeURIComponent(nomor)}`, { signal: muat.signal, cache: "no-store" })
      .then((struk) => {
        if (!muat.signal.aborted) aturHasil({ struk, asal: window.location.origin });
      })
      .catch((error: unknown) => {
        if (muat.signal.aborted) return;
        const tidakDitemukan = error instanceof ErrorApi && error.status === 404;
        aturHasil({
          tidakDitemukan,
          error: tidakDitemukan ? "Struk tidak ditemukan" : error instanceof Error ? error.message : "Gagal memuat struk",
        });
      });
    return () => muat.abort();
  }, [nomor, percobaan]);

  if (!hasil) return <p role="status" className="rounded-2xl bg-white p-5">Memuat struk…</p>;

  if ("error" in hasil) {
    return (
      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <h1 className="font-judul text-2xl font-bold text-blue-950">Struk belanja</h1>
        <p role={hasil.tidakDitemukan ? "status" : "alert"} className="rounded-xl bg-amber-50 p-3 text-amber-950">{hasil.error}</p>
        <div className="flex flex-wrap gap-2">
          {!hasil.tidakDitemukan && (
            <button type="button" className={gayaKembali} onClick={() => { aturHasil(null); aturPercobaan(percobaan + 1); }}>
              Coba lagi
            </button>
          )}
          <Link href="/kasir" className={gayaKembali}>Transaksi baru</Link>
        </div>
      </section>
    );
  }

  const { struk, asal } = hasil;
  return (
    <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm" aria-labelledby="judul-struk">
      <header className="bg-blue-950 px-5 py-5 text-white sm:px-7">
        <div className="flex items-center gap-2.5">
          <Image src="/ikon-192.png" alt="" width={40} height={40} unoptimized className="rounded-xl" />
          <p className="font-semibold text-blue-100">Warung Restok</p>
        </div>
        <h1 id="judul-struk" className="mt-3 font-judul text-2xl font-bold">Struk belanja</h1>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-blue-100">
          <p className="font-semibold break-all tabular-nums">{struk.nomor_struk}</p>
          <time dateTime={struk.dibuat_pada}>{formatTanggalWIB(struk.dibuat_pada)}</time>
        </div>
      </header>

      <div className="space-y-5 px-5 py-5 sm:px-7">
        <section aria-labelledby="judul-rincian">
          <h2 id="judul-rincian" className="mb-2 font-judul text-lg font-bold">Rincian belanja</h2>
          <ul className="divide-y divide-stone-200">
            {struk.items.map((item, urutan) => (
              <li key={`${item.nama}-${urutan}`} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-semibold break-words">{item.nama}</p>
                  <p className="mt-1 text-sm text-slate-600 tabular-nums">{item.jumlah} × {formatRupiah(item.harga_jual)}</p>
                </div>
                <p className="shrink-0 font-semibold tabular-nums">{formatRupiah(item.subtotal)}</p>
              </li>
            ))}
          </ul>
        </section>

        <dl className="space-y-2 rounded-xl bg-blue-50 p-4 text-sm text-blue-950 tabular-nums">
          <div className="flex items-baseline justify-between gap-2 border-b border-blue-200 pb-2 text-base font-bold">
            <dt>Total</dt><dd className="text-xl">{formatRupiah(struk.total)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>Metode pembayaran</dt><dd className="font-semibold">{struk.metode === "tunai" ? "Tunai" : "Non-tunai"}</dd>
          </div>
          {struk.metode === "tunai" && (
            <>
              <div className="flex justify-between gap-2">
                <dt>Uang diterima</dt><dd className="font-semibold">{formatRupiah(struk.uang_diterima)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Kembalian</dt><dd className="font-semibold">{formatRupiah(struk.kembalian)}</dd>
              </div>
            </>
          )}
        </dl>

        {process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && <p className="text-sm text-slate-600">Struk demo tersimpan di browser ini.</p>}
        <div className="grid gap-2 sm:grid-cols-2">
          <a
            href={linkWhatsAppStruk(struk.nomor_struk, asal)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-900 px-4 py-2 text-sm font-bold text-white hover:bg-blue-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Kirim via WhatsApp
          </a>
          <Link href="/kasir" className={gayaKembali}>Transaksi baru</Link>
        </div>
      </div>
    </article>
  );
}
