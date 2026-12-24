"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useContext, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { api } from "@/lib/api";
import EmblemWarung from "@/components/EmblemWarung";
import { KonteksSesi } from "@/components/PembatasPeran";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";
import {
  IkonAgen,
  IkonAsisten,
  IkonDasbor,
  IkonKasir,
  IkonKeluar,
  IkonLaporan,
  IkonProduk,
  IkonRiwayat,
} from "@/components/tampilan/Ikon";

const menu = [
  { label: "Dasbor", href: "/admin", Ikon: IkonDasbor },
  { label: "Produk", href: "/admin/produk", Ikon: IkonProduk },
  { label: "Agen", href: "/admin/agen", Ikon: IkonAgen },
  { label: "Asisten", href: "/admin/asisten", Ikon: IkonAsisten },
  { label: "Laporan", href: "/admin/laporan", Ikon: IkonLaporan },
  { label: "Riwayat", href: "/admin/riwayat", Ikon: IkonRiwayat },
  { label: "Akun kasir", href: "/admin/pengguna", Ikon: IkonKasir },
];

export default function NavAdmin() {
  const halaman = usePathname();
  const sesi = useContext(KonteksSesi);
  const animasi = useBisaAnimasi();
  const [menuTerbuka, aturMenuTerbuka] = useState(false);
  const tombolMenu = useRef<HTMLButtonElement>(null);
  const [sedangKeluar, aturSedangKeluar] = useState(false);
  const [pesanError, aturPesanError] = useState("");

  async function keluar() {
    aturSedangKeluar(true);
    aturPesanError("");
    try {
      await api<{ ok: true }>("/api/auth/logout", { method: "POST" });
      window.location.replace("/login");
    } catch (error) {
      aturPesanError(error instanceof Error ? error.message : "Gagal keluar");
      aturSedangKeluar(false);
    }
  }

  return (
    <nav
      aria-label="Navigasi admin"
      className="border-b border-garis bg-permukaan text-tinta lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-r lg:border-b-0"
    >
      <div className="mx-auto flex h-full max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6 lg:gap-6 lg:px-4 lg:py-5">
        <div className="flex min-w-0 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <EmblemWarung />
            <div className="min-w-0">
              <p className="font-judul text-base leading-tight font-extrabold tracking-tight text-tinta wrap-anywhere">
                {sesi?.nama_warung ?? "Asisten Restok Warung"}
              </p>
              {sesi?.demo && (
                <p className="mt-0.5 inline-flex rounded-full bg-aksen-muda px-2 py-0.5 text-[11px] font-bold text-aksen">
                  Mode demo
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 lg:hidden">
            <Link href="/kasir" className="tombol-kedua px-3 text-xs">
              Buka kasir
            </Link>
            <button
              type="button"
              onClick={keluar}
              disabled={sedangKeluar}
              className="tombol-kedua px-3 text-xs"
            >
              {sedangKeluar ? "Keluar…" : "Keluar"}
            </button>
          </div>
        </div>

        <ul className="nav-bawah grid grid-cols-4 gap-1 lg:static lg:grid-cols-1 lg:gap-1">
          {menu.map(({ label, href, Ikon }) => {
            const aktif = halaman === href;
            return (
              <li key={href} className={`relative ${["/admin", "/admin/produk", "/admin/asisten"].includes(href) ? "" : "hidden lg:block"}`}>
                <Link
                  href={href}
                  aria-current={aktif ? "page" : undefined}
                  className={`relative z-10 flex min-h-14 w-full flex-col items-center justify-center gap-1 lg:min-h-11 lg:flex-row lg:gap-2 rounded-xl px-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen sm:text-sm lg:justify-start lg:px-3 ${aktif ? "font-extrabold text-di-aksen" : "text-redup hover:bg-halus hover:text-tinta"}`}
                >
                  {aktif && (
                    animasi ? (
                      <motion.span
                        layoutId="penanda-nav-admin"
                        transition={{ duration: 0.25 }}
                        aria-hidden="true"
                        className="absolute inset-0 -z-10 rounded-xl bg-aksen"
                      />
                    ) : (
                      <span aria-hidden="true" className="absolute inset-0 -z-10 rounded-xl bg-aksen" />
                    )
                  )}
                  <Ikon className={`size-4 shrink-0 ${aktif ? "text-di-aksen" : "text-redup"}`} />
                  <span>{label}</span>
                </Link>
              </li>
            );
          })}
          <li className="lg:hidden">
            <button ref={tombolMenu} type="button" aria-haspopup="dialog" aria-expanded={menuTerbuka}
              onClick={() => aturMenuTerbuka(true)}
              className={`flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-xl text-xs font-bold ${!["/admin", "/admin/produk", "/admin/asisten"].includes(halaman) ? "bg-aksen-muda text-aksen" : "text-redup"}`}>
              <span aria-hidden="true" className="text-lg leading-4">•••</span>Lainnya
            </button>
          </li>
        </ul>
        {menuTerbuka && <MenuLainnya halaman={halaman} keluar={keluar} sedangKeluar={sedangKeluar}
          tutup={() => { aturMenuTerbuka(false); tombolMenu.current?.focus(); }} /> }

        <div className="hidden gap-1.5 border-t border-garis pt-4 lg:mt-auto lg:flex lg:flex-col">
          <Link
            href="/kasir"
            className="inline-flex min-h-11 items-center gap-2.5 rounded-xl bg-halus px-3 text-sm font-semibold text-tinta transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen"
          >
            <IkonKasir className="size-4 text-aksen" />
            Buka kasir
          </Link>
          <button
            type="button"
            onClick={keluar}
            disabled={sedangKeluar}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold text-redup transition-colors hover:bg-halus hover:text-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen disabled:cursor-default disabled:opacity-45"
          >
            <IkonKeluar className="size-4" />
            {sedangKeluar ? "Sedang keluar…" : "Keluar"}
          </button>
          {pesanError && <p role="alert" className="w-full rounded-xl bg-bahaya-latar p-2.5 text-xs font-semibold text-bahaya">{pesanError}</p>}
        </div>
        {pesanError && <p role="alert" className="w-full rounded-xl bg-bahaya-latar p-2.5 text-xs font-semibold text-bahaya lg:hidden">{pesanError}</p>}
      </div>
    </nav>
  );
}

function MenuLainnya({ halaman, tutup, keluar, sedangKeluar }: {
  halaman: string; tutup: () => void; keluar: () => void; sedangKeluar: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} aria-labelledby="judul-menu-lainnya" onClose={tutup}
    className="menu-lainnya border border-garis bg-permukaan p-5 text-tinta shadow-2xl backdrop:bg-black/75">
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 id="judul-menu-lainnya" className="font-judul text-xl font-extrabold">Menu lainnya</h2>
      <button type="button" onClick={() => dialog.current?.close()} className="tombol-kedua" aria-label="Tutup menu">Tutup</button>
    </div>
    <ul className="grid grid-cols-2 gap-2">
      {menu.filter(({ href }) => !["/admin", "/admin/produk", "/admin/asisten"].includes(href)).map(({ label, href, Ikon }) =>
        <li key={href}><Link href={href} aria-current={halaman === href ? "page" : undefined}
          onClick={() => dialog.current?.close()}
          className="flex min-h-16 items-center gap-3 rounded-xl border border-garis bg-halus p-3 text-sm font-bold">
          <Ikon className="size-5 shrink-0 text-aksen" />{label}
        </Link></li>)}
    </ul>
    <button type="button" disabled={sedangKeluar} onClick={keluar} className="tombol-kedua mt-4 w-full">
      <IkonKeluar className="size-4" />{sedangKeluar ? "Sedang keluar…" : "Keluar"}
    </button>
  </dialog>;
}
