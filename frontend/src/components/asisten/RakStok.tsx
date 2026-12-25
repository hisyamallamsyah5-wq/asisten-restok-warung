"use client";

import { useState, type PointerEvent } from "react";
import { motion } from "motion/react";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";

const ITEM_RAK = [
  { id: "beras", nama: "Beras Medium", kode: "BRS", stok: 2, warna: "#fff8e7", sisi: "#b9ae95", perintah: "Cek stok Beras Medium dan bandingkan harga Agen termurah" },
  { id: "minyak", nama: "Minyak Goreng", kode: "MYK", stok: 1, warna: "#facc15", sisi: "#a16207", perintah: "Siapkan belanja stok Minyak Goreng dan barang menipis minggu ini, budget 2 juta" },
  { id: "gula", nama: "Gula Pasir", kode: "GLA", stok: 2, warna: "#e4e4e7", sisi: "#71717a", perintah: "Bandingkan harga Gula Pasir dari semua Agen yang melayani wilayah ini" },
];

// Mini rak 3D interaktif untuk halaman Asisten (tanpa gambar AI, 60fps).
// Mengklik kotak barang langsung mengisi perintah Asisten untuk barang tersebut.
export default function RakStok({ pilihPerintah }: { pilihPerintah?: (perintah: string) => void }) {
  const gerak = useBisaAnimasi();
  const [sudut, aturSudut] = useState({ x: 10, y: -12 });
  const [terpilih, aturTerpilih] = useState<string | null>(null);

  function ikuti(event: PointerEvent<HTMLDivElement>) {
    if (!gerak || event.pointerType !== "mouse") return;
    const batas = event.currentTarget.getBoundingClientRect();
    aturSudut({
      x: 10 - ((event.clientY - batas.y) / batas.height - 0.5) * 10,
      y: -12 + ((event.clientX - batas.x) / batas.width - 0.5) * 16,
    });
  }

  return (
    <div
      onPointerMove={ikuti}
      onPointerLeave={() => aturSudut({ x: 10, y: -12 })}
      style={{ perspective: "900px" }}
      className="w-full max-w-56 shrink-0"
    >
      <motion.div
        animate={gerak ? { rotateX: sudut.x, rotateY: sudut.y } : undefined}
        transition={{ type: "spring", stiffness: 240, damping: 24 }}
        className="rounded-2xl border border-garis bg-latar p-3"
      >
        <div
          aria-hidden="true"
          className="mb-2.5 h-2 rounded-t"
          style={{ background: "repeating-linear-gradient(90deg, #facc15 0 14px, #fff8e7 14px 28px)" }}
        />
        <div className="grid grid-cols-3 gap-1.5">
          {ITEM_RAK.map((item) => {
            const aktif = terpilih === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={`Siapkan perintah restok ${item.nama}`}
                onClick={() => {
                  aturTerpilih(item.id);
                  pilihPerintah?.(item.perintah);
                }}
                className={`flex cursor-pointer flex-col items-center rounded-xl border p-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-aksen ${aktif ? "border-aksen bg-aksen-muda" : "border-garis bg-permukaan hover:border-zinc-500"}`}
              >
                <svg viewBox="0 0 44 44" className="size-9" aria-hidden="true">
                  <polygon points="8,16 22,22 22,36 8,30" fill={item.warna} stroke="#0b0b0c" strokeWidth="1" />
                  <polygon points="22,22 36,16 36,30 22,36" fill={item.sisi} stroke="#0b0b0c" strokeWidth="1" />
                  <polygon points="22,10 36,16 22,22 8,16" fill={item.warna} stroke="#0b0b0c" strokeWidth="1" />
                </svg>
                <span className="mt-1 font-mono text-[10px] font-bold text-tinta">{item.kode}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-center text-[11px] font-semibold text-redup">
          Ketuk kotak untuk isi perintah
        </p>
      </motion.div>
    </div>
  );
}
