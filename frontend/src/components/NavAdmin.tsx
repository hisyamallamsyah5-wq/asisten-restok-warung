"use client";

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
    <nav aria-label="Navigasi admin" className="border-b border-blue-200 bg-blue-50 text-blue-950">
      <div className="mx-auto max-w-6xl px-4 py-2">
        <ul className="flex flex-wrap gap-1">
          {menu.map(({ label, href }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={halaman === href ? "page" : undefined}
                className="inline-flex min-h-11 min-w-11 items-center rounded-lg px-3 text-sm font-semibold hover:bg-blue-100 aria-[current=page]:bg-blue-900 aria-[current=page]:text-white"
              >
                {label}
              </Link>
            </li>
          ))}
          <li className="sm:ml-auto">
            <button
              type="button"
              onClick={keluar}
              disabled={sedangKeluar}
              className="min-h-11 min-w-11 rounded-lg px-3 text-sm font-semibold hover:bg-blue-100 disabled:opacity-60"
            >
              {sedangKeluar ? "Sedang keluar…" : "Keluar"}
            </button>
          </li>
        </ul>
        {pesanError && <p role="alert" className="mt-2 text-sm text-red-800">{pesanError}</p>}
      </div>
    </nav>
  );
}
