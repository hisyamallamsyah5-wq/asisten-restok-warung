"use client";

import Muncul from "@/components/tampilan/Muncul";

type Varian = "asisten" | "laporan" | "riwayat" | "harga" | "penyalur";

type Properti = {
  judul: string;
  deskripsi: string;
  varian?: Varian;
};

export default function PanggungAdmin({ judul, deskripsi, varian = "asisten" }: Properti) {
  return (
    <Muncul as="header" gaya="naik" className="border-b border-garis pb-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <h1 className="font-judul text-3xl font-extrabold tracking-tight text-tinta sm:text-4xl">{judul}</h1>
        {varian === "asisten" && process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && (
          <span className="rounded-full bg-aksen-muda px-2.5 py-0.5 text-xs font-bold text-aksen">Mode demo</span>
        )}
      </div>
      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-redup sm:text-base">{deskripsi}</p>
    </Muncul>
  );
}
