"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useReducer, useState } from "react";
import EmblemWarung from "@/components/EmblemWarung";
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

  const daftarProduk = katalog?.produk?.filter(({ nama }) =>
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
    <div className="min-h-dvh bg-latar font-warung text-tinta">
      <header className="sticky top-0 z-20 border-b border-garis bg-permukaan">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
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

      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-7">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-garis pb-4">
          <div>
            <h1 className="font-judul text-3xl font-extrabold tracking-tight text-tinta sm:text-4xl">Kasir</h1>
            <p className="mt-1 text-sm text-redup">Ketuk barang untuk memasukkan ke keranjang, lalu selesaikan pembayaran.</p>
          </div>
          <a className="tombol-kedua md:hidden" href="#keranjang">
            <IkonKeranjang className="size-4 text-aksen" />
            Lihat keranjang
          </a>
        </div>

        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(18rem,35%)] lg:gap-6">
          <section aria-labelledby="judul-daftar-produk" className="min-w-0 space-y-4">
            <h2 id="judul-daftar-produk" className="font-judul text-lg font-extrabold text-tinta">Daftar barang</h2>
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
                ? <GridProduk produk={daftarProduk} items={keranjang.items} tambah={(produk) => ubahKeranjang({ jenis: "tambah", produk })} />
                : <p role="status" className="kartu p-5 text-sm font-medium text-redup">{katalog?.produk?.length ? "Barang tidak ditemukan" : "Belum ada barang"}</p>
            )}
          </section>

          <Muncul gaya="kanan" tunda={0.04} className="md:sticky md:top-20">
            <Keranjang keranjang={keranjang} ubah={ubahKeranjang} bayar={() => aturBukaBayar(true)} />
          </Muncul>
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
