"use client";

import type { ReactNode } from "react";
import Muncul from "@/components/tampilan/Muncul";

type Varian = "asisten" | "laporan" | "riwayat" | "harga" | "penyalur" | "umum";

type Properti = {
  judul: string;
  deskripsi: string;
  labelAtas?: string | null;
  lencana?: ReactNode;
  aksi?: ReactNode;
  varian?: Varian;
};

export default function PanggungAdmin({
  judul,
  deskripsi,
  labelAtas,
  lencana,
  aksi,
  varian = "umum",
}: Properti) {
  return (
    <Muncul
      as="header"
      gaya="naik"
      className="flex flex-col gap-4 border-b border-garis pb-5 lg:flex-row lg:items-end lg:justify-between"
    >
      <div className="min-w-0 flex-1 space-y-1">
        {labelAtas && (
          <p className="font-mono text-xs font-bold tracking-wider text-aksen uppercase">
            {labelAtas}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-judul text-3xl font-extrabold tracking-tight text-tinta sm:text-4xl">
            {judul}
          </h1>
          {lencana}
          {!lencana && varian === "asisten" && process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && (
            <span className="rounded-full bg-aksen-muda px-2.5 py-0.5 text-xs font-bold text-aksen">
              Mode demo
            </span>
          )}
        </div>
        <p className="max-w-xl text-sm leading-relaxed text-redup lg:truncate">{deskripsi}</p>
      </div>
      {aksi && <div className="flex shrink-0 flex-wrap items-center gap-2">{aksi}</div>}
    </Muncul>
  );
}
