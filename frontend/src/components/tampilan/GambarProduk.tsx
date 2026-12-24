"use client";

import Image from "next/image";
import { useState } from "react";
import { gambarProduk } from "@/lib/gambar";

export default function GambarProduk({ nama, kategori, ukuran = 160, className = "" }: {
  nama: string; kategori: string; ukuran?: number; className?: string;
}) {
  const [gagal, aturGagal] = useState(false);
  return <Image src={gagal ? "/gambar/cadangan.webp" : gambarProduk(nama, kategori)}
    alt="" width={ukuran} height={ukuran} sizes={`${ukuran}px`}
    onError={() => aturGagal(true)} className={`object-contain ${className}`} />;
}
