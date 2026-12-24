"use client";

import { useState, type PointerEvent } from "react";
import { motion } from "motion/react";
import GambarProduk from "@/components/tampilan/GambarProduk";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";

export default function RakStok() {
  const gerak = useBisaAnimasi();
  const [sudut, aturSudut] = useState({ x: -12, y: -22 });
  function ikuti(event: PointerEvent<HTMLButtonElement>) {
    if (!gerak || event.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const batas = event.currentTarget.getBoundingClientRect();
    aturSudut({ x: -12 + ((event.clientY - batas.y) / batas.height - 0.5) * -12,
      y: -22 + ((event.clientX - batas.x) / batas.width - 0.5) * 20 });
  }
  const isi = <><div className="rak-atas" /><div className="rak-kanan" />
    <div className="rak-depan">
      <div className="flex items-end justify-center gap-1">
        <GambarProduk nama="Beras Medium" kategori="Sembako" ukuran={50} className="rounded-lg" />
        <GambarProduk nama="Minyak Goreng" kategori="Sembako" ukuran={60} className="rounded-lg" />
        <GambarProduk nama="Susu UHT" kategori="Minuman" ukuran={45} className="rounded-lg" />
      </div>
      <span className="mt-3 inline-block rounded bg-krem px-3 py-1 font-judul text-sm font-extrabold text-latar">Stok siap</span>
    </div></>;
  return <button type="button" aria-label="Putar rak stok" className="rak-panggung" onPointerMove={ikuti}
    onPointerLeave={() => aturSudut({ x: -12, y: -22 })}
    onClick={() => { if (gerak) aturSudut((lama) => ({ x: -12, y: lama.y === -22 ? 15 : -22 })); }}>
    {gerak ? <motion.div className="rak-objek" animate={{ rotateX: sudut.x, rotateY: sudut.y }} transition={{ duration: 0.2 }}>{isi}</motion.div>
      : <div className="rak-objek">{isi}</div>}
  </button>;
}
