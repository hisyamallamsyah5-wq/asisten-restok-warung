"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useContext, useState } from "react";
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

        <ul className="grid grid-cols-3 gap-1 sm:grid-cols-4 lg:grid-cols-1 lg:gap-1">
          {menu.map(({ label, href, Ikon }) => {
            const aktif = halaman === href;
            return (
              <li key={href} className="relative">
                <Link
                  href={href}
                  aria-current={aktif ? "page" : undefined}
                  className={`relative z-10 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen sm:text-sm lg:justify-start lg:px-3 ${aktif ? "font-extrabold text-di-aksen" : "text-redup hover:bg-halus hover:text-tinta"}`}
                >
                  {aktif && (
                    animasi ? (
                      <motion.span
                        layoutId="penanda-nav-admin"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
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
        </ul>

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
