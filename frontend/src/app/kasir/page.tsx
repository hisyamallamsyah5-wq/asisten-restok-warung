"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useReducer, useState } from "react";
import DialogBayar from "@/components/kasir/DialogBayar";
import GridProduk from "@/components/kasir/GridProduk";
import Keranjang from "@/components/kasir/Keranjang";
import { api } from "@/lib/api";
import { keranjangAwal, keranjangReducer } from "@/lib/keranjang";
import type { Produk } from "@/lib/types";

type Katalog = { produk: Produk[]; error: null } | { produk: null; error: string };

export default function KasirPage() {
  const router = useRouter();
  const [keranjang, ubahKeranjang] = useReducer(keranjangReducer, keranjangAwal);
  const [katalog, aturKatalog] = useState<Katalog | null>(null);
  const [percobaan, aturPercobaan] = useState(0);
  const [cari, aturCari] = useState("");
  const [bukaBayar, aturBukaBayar] = useState(false);

  useEffect(() => {
    const muat = new AbortController();
    api<Produk[]>("/api/produk", { signal: muat.signal, cache: "no-store" })
      .then((produk) => { if (!muat.signal.aborted) aturKatalog({ produk, error: null }); })
      .catch((error: unknown) => {
        if (!muat.signal.aborted) {
          aturKatalog({ produk: null, error: error instanceof Error ? error.message : "Gagal memuat barang" });
        }
      });
    return () => muat.abort();
  }, [percobaan]);

  const daftarProduk = katalog?.produk?.filter(({ nama }) =>
    nama.toLocaleLowerCase("id-ID").includes(cari.trim().toLocaleLowerCase("id-ID")),
  );

  return (
    <div className="min-h-dvh bg-krem font-warung text-slate-950">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Image src="/ikon-192.png" width={40} height={40} alt="" unoptimized className="rounded-xl" />
            <span className="text-sm font-bold text-blue-950 sm:text-base">Asisten Restok Warung</span>
          </div>
          <div className="flex items-center gap-2">
            {process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && (
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-950">Mode demo</span>
            )}
            <Link href="/login" className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-bold text-blue-900 underline underline-offset-4 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:text-sm">
              Masuk pemilik
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
        <h1 className="mb-4 font-judul text-3xl font-bold tracking-tight text-blue-950 sm:mb-6 sm:text-4xl">Kasir</h1>
        <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(17rem,34%)] lg:gap-6">
          <section aria-labelledby="judul-daftar-produk" className="min-w-0 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 id="judul-daftar-produk" className="font-judul text-lg font-bold">Daftar barang</h2>
              <a
                className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-blue-900 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 md:hidden"
                href="#keranjang"
              >
                Lihat keranjang
              </a>
            </div>
            <label htmlFor="cari-barang" className="sr-only">Cari barang</label>
            <input
              id="cari-barang"
              type="search"
              value={cari}
              onChange={(event) => aturCari(event.target.value)}
              placeholder="Cari barang"
              className="min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-base placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            />
            {katalog === null && <p role="status" className="rounded-xl border border-stone-200 bg-white p-4 text-sm">Memuat daftar barang…</p>}
            {katalog?.error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-950">
                <p role="alert">{katalog.error}</p>
                <button type="button" onClick={() => { aturKatalog(null); aturPercobaan(percobaan + 1); }} className="mt-2 min-h-11 cursor-pointer rounded-lg px-2 font-semibold underline underline-offset-4">Coba lagi</button>
              </div>
            )}
            {daftarProduk && (
              daftarProduk.length > 0
                ? <GridProduk produk={daftarProduk} items={keranjang.items} tambah={(produk) => ubahKeranjang({ jenis: "tambah", produk })} />
                : <p role="status" className="rounded-xl border border-stone-200 bg-white p-4 text-sm">{katalog?.produk?.length ? "Barang tidak ditemukan" : "Belum ada barang"}</p>
            )}
          </section>
          <Keranjang keranjang={keranjang} ubah={ubahKeranjang} bayar={() => aturBukaBayar(true)} />
        </div>
      </main>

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
