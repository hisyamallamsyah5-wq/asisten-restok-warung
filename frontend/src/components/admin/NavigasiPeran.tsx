"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useContext } from "react";
import EmblemWarung from "@/components/EmblemWarung";
import { KonteksSesi } from "@/components/PembatasPeran";
import { HasilSimpan, sekunder } from "@/components/admin/KontrolForm";
import { useSimpan } from "@/hooks/useSimpan";
import { api } from "@/lib/api";

export default function NavigasiPeran({ peran }: { peran: "penyalur" | "pengelola" }) {
  const sesi = useContext(KonteksSesi);
  const path = usePathname();
  const { hasil, sibuk, simpan } = useSimpan();
  const tujuan = peran === "penyalur"
    ? [["/agen", "Beranda"], ["/agen/profil", "Profil"], ["/agen/harga", "Harga barang"]]
    : [];
  return (
    <div className="border-b border-garis bg-permukaan text-tinta">
      <nav aria-label="Navigasi akun" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <EmblemWarung />
        <p className="min-w-0 grow font-judul font-bold wrap-anywhere">{sesi?.nama_penyalur ?? "Pengelola"}</p>
        {tujuan.map(([href, nama]) => (
          <Link key={href} href={href} aria-current={href === path ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-bold hover:bg-halus focus-visible:outline-2 focus-visible:outline-aksen aria-[current=page]:bg-aksen-muda aria-[current=page]:text-aksen">
            {nama}
          </Link>
        ))}
        <button type="button" className={sekunder} disabled={sibuk} onClick={() => simpan(async () => {
          await api("/api/auth/logout", { method: "POST" });
          window.location.replace("/login");
        })}>{sibuk ? "Sedang keluar…" : "Keluar"}</button>
      </nav>
      <HasilSimpan hasil={hasil} />
    </div>
  );
}
