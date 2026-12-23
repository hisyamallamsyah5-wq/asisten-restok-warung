"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";

const menu = [
  { label: "Dasbor", href: "/admin" },
  { label: "Produk", href: "/admin/produk" },
  { label: "Asisten", href: "/admin/asisten" },
  { label: "Laporan", href: "/admin/laporan" },
  { label: "Riwayat", href: "/admin/riwayat" },
];

export default function NavAdmin() {
  const halaman = usePathname();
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
    <nav aria-label="Navigasi admin" className="border-b border-blue-900 bg-blue-950 text-white lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-r lg:border-b-0">
      <div className="mx-auto flex h-full max-w-6xl flex-col gap-2.5 px-3 py-3 sm:px-6 lg:gap-5 lg:px-4 lg:pt-6 lg:pb-12">
        <div className="flex items-center gap-2.5 px-1">
          <Image src="/ikon-192.png" width={40} height={40} alt="" unoptimized className="rounded-xl" />
          <span className="font-judul text-lg leading-tight font-bold">Asisten Restok Warung</span>
        </div>
        <ul className="grid grid-cols-5 gap-1 lg:grid-cols-1 lg:gap-2">
          {menu.map(({ label, href }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={halaman === href ? "page" : undefined}
                className="flex min-h-11 w-full items-center justify-center rounded-lg px-1.5 text-xs font-semibold text-blue-100 hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white aria-[current=page]:bg-blue-50 aria-[current=page]:text-blue-950 sm:text-sm lg:justify-start lg:px-3"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap justify-between gap-2 border-t border-blue-900 pt-1.5 lg:mt-auto lg:flex-col">
          <Link href="/kasir" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-blue-100 hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            Buka kasir
          </Link>
          <button
            type="button"
            onClick={keluar}
            disabled={sedangKeluar}
            className="min-h-11 cursor-pointer rounded-lg px-3 text-left text-sm font-semibold text-blue-100 hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-default disabled:opacity-60"
          >
            {sedangKeluar ? "Sedang keluar…" : "Keluar"}
          </button>
          {pesanError && <p role="alert" className="w-full rounded-lg bg-red-50 p-2 text-sm text-red-900">{pesanError}</p>}
        </div>
      </div>
    </nav>
  );
}
