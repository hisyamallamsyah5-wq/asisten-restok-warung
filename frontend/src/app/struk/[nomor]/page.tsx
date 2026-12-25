"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import EmblemWarung from "@/components/EmblemWarung";
import Muncul from "@/components/tampilan/Muncul";
import { IkonPeringatan, IkonStruk } from "@/components/tampilan/Ikon";
import { api, ErrorApi } from "@/lib/api";
import { formatRupiah, formatTanggalWIB } from "@/lib/format";
import { linkWhatsAppStruk } from "@/lib/keranjang";
import type { StrukLengkap } from "@/lib/types";

type HasilStruk = { struk: StrukLengkap; asal: string } | { error: string; tidakDitemukan: boolean };

export default function StrukPage() {
  return (
    <main className="min-h-dvh bg-latar px-4 py-8 font-warung text-tinta sm:py-12">
      <div className="mx-auto max-w-xl">
        <Suspense fallback={<p role="status" className="kartu p-5 text-sm font-medium text-redup">Memuat struk…</p>}>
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

  if (!hasil) return <p role="status" className="kartu p-5 text-sm font-medium text-redup">Memuat struk…</p>;

  if ("error" in hasil) {
    return (
      <section className="kartu space-y-4 p-6">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="grid size-11 place-items-center rounded-xl bg-aksen-muda text-aksen">
            <IkonPeringatan className="size-5" />
          </span>
          <h1 className="font-judul text-2xl font-extrabold text-tinta">Struk belanja</h1>
        </div>
        <p role={hasil.tidakDitemukan ? "status" : "alert"} className="rounded-xl border border-aksen/35 bg-aksen-muda p-3.5 text-sm font-semibold text-aksen">
          {hasil.error}
        </p>
        <div className="flex flex-wrap gap-2">
          {!hasil.tidakDitemukan && (
            <button type="button" className="tombol-kedua" onClick={() => { aturHasil(null); aturPercobaan(percobaan + 1); }}>
              Coba lagi
            </button>
          )}
          <Link href="/kasir" className="tombol-utama">Transaksi baru</Link>
        </div>
      </section>
    );
  }

  const { struk, asal } = hasil;
  return (
    <Muncul as="article" gaya="skala" className="struk-kertas overflow-hidden" data-cetak="struk" aria-labelledby="judul-struk">
      <header className="border-b border-garis bg-halus px-6 py-5 text-tinta sm:px-7">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <EmblemWarung />
            <p className="min-w-0 font-judul text-lg font-extrabold text-tinta wrap-anywhere">{struk.nama_warung}</p>
          </div>
          <IkonStruk className="size-5 shrink-0 text-aksen" />
        </div>
        <h1 id="judul-struk" className="mt-4 font-judul text-2xl font-extrabold">Struk belanja</h1>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-medium text-redup">
          <p className="break-all tabular-nums">{struk.nomor_struk}</p>
          <time dateTime={struk.dibuat_pada}>{formatTanggalWIB(struk.dibuat_pada)}</time>
        </div>
      </header>

      <div className="space-y-5 px-6 py-6 sm:px-7">
        <section aria-labelledby="judul-rincian">
          <h2 id="judul-rincian" className="mb-2 font-judul text-lg font-extrabold text-tinta">Rincian belanja</h2>
          <ul className="divide-y divide-dashed divide-garis">
            {struk.items.map((item, urutan) => (
              <li key={`${item.nama}-${urutan}`} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-bold break-words text-tinta">{item.nama}</p>
                  <p className="mt-0.5 text-xs text-redup tabular-nums">{item.jumlah} × {formatRupiah(item.harga_jual)}</p>
                </div>
                <p className="shrink-0 font-bold text-tinta tabular-nums">{formatRupiah(item.subtotal)}</p>
              </li>
            ))}
          </ul>
        </section>

        <dl className="space-y-2 rounded-xl bg-halus p-4 text-sm text-tinta tabular-nums">
          <div className="flex items-baseline justify-between gap-2 border-b border-garis pb-2.5 text-base font-extrabold">
            <dt>Total</dt>
            <dd className="font-judul text-2xl text-aksen">{formatRupiah(struk.total)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-redup">Metode pembayaran</dt>
            <dd className="font-bold">{struk.metode === "tunai" ? "Tunai" : "Non-tunai"}</dd>
          </div>
          {struk.metode === "tunai" && (
            <>
              <div className="flex justify-between gap-2">
                <dt className="text-redup">Uang diterima</dt>
                <dd className="font-bold">{formatRupiah(struk.uang_diterima)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-redup">Kembalian</dt>
                <dd className="font-bold text-aksen">{formatRupiah(struk.kembalian)}</dd>
              </div>
            </>
          )}
        </dl>

        <p className="text-center text-xs font-semibold text-redup">Terima kasih sudah belanja di warung kami.</p>
        <button type="button" onClick={() => window.print()} className="kontrol-struk tombol-kedua w-full">Cetak struk</button>
        {process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && (
          <p className="text-xs text-redup">Struk demo tersimpan di browser ini.</p>
        )}
        <div className="kontrol-struk grid gap-2.5 sm:grid-cols-2">
          <a
            href={linkWhatsAppStruk(struk.nomor_struk, asal)}
            target="_blank"
            rel="noopener noreferrer"
            className="tombol-utama min-h-12"
          >
            Kirim via WhatsApp
          </a>
          <Link href="/kasir" className="tombol-kedua min-h-12">
            Transaksi baru
          </Link>
        </div>
      </div>
    </Muncul>
  );
}
