"use client";

import { useRef, useState, type PointerEvent } from "react";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { inisialProduk } from "@/lib/gambar";
import type { Produk } from "@/lib/types";

// Mini rak 3D interaktif dari data asli /api/produk (maksimal 6 barang dengan stok <= stok_minimum).
// Miring hanya via CSS variable pada pointer mouse (tanpa setState per gerakan).
export default function RakStok({ pilihPerintah }: { pilihPerintah?: (perintah: string) => void }) {
  const gerak = useBisaAnimasi();
  const { data, error } = useDataAdmin<Produk[]>("/api/produk");
  const kartuRef = useRef<HTMLDivElement>(null);
  const [terpilih, aturTerpilih] = useState<string | null>(null);

  const kritis = data
    ? [...data]
        .filter((item) => item.stok <= item.stok_minimum)
        .sort((a, b) => {
          if (a.stok === 0 && b.stok !== 0) return -1;
          if (b.stok === 0 && a.stok !== 0) return 1;
          const rasioA = a.stok / Math.max(1, a.stok_minimum);
          const rasioB = b.stok / Math.max(1, b.stok_minimum);
          if (rasioA !== rasioB) return rasioA - rasioB;
          return a.stok - b.stok;
        })
        .slice(0, 6)
    : [];

  function ikuti(event: PointerEvent<HTMLDivElement>) {
    if (!gerak || event.pointerType !== "mouse" || !kartuRef.current) return;
    const batas = event.currentTarget.getBoundingClientRect();
    const rx = 6 - ((event.clientY - batas.y) / batas.height - 0.5) * 10;
    const ry = -6 + ((event.clientX - batas.x) / batas.width - 0.5) * 12;
    kartuRef.current.style.setProperty("--rak-rx", `${rx.toFixed(2)}deg`);
    kartuRef.current.style.setProperty("--rak-ry", `${ry.toFixed(2)}deg`);
  }

  function lepas() {
    if (!kartuRef.current) return;
    kartuRef.current.style.setProperty("--rak-rx", "6deg");
    kartuRef.current.style.setProperty("--rak-ry", "-6deg");
  }

  return (
    <div
      onPointerMove={ikuti}
      onPointerLeave={lepas}
      style={{ perspective: "900px" }}
      className="w-full max-w-64 shrink-0"
    >
      <div
        ref={kartuRef}
        style={
          gerak
            ? {
                transform: "rotateX(var(--rak-rx, 6deg)) rotateY(var(--rak-ry, -6deg))",
                transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
              }
            : undefined
        }
        className="rounded-2xl border border-garis bg-latar p-3"
      >
        <div
          aria-hidden="true"
          className="mb-2.5 h-2 rounded-t"
          style={{ background: "repeating-linear-gradient(90deg, #facc15 0 14px, #fff8e7 14px 28px)" }}
        />

        {data === null ? (
          <p role="status" className="py-5 text-center text-xs font-medium text-redup">
            {error ? "Gagal memuat stok rak." : "Memuat stok rak…"}
          </p>
        ) : kritis.length === 0 ? (
          <div className="rounded-xl border border-garis bg-permukaan px-3 py-5 text-center">
            <p className="text-xs font-bold text-sukses">Semua stok aman</p>
            <p className="mt-1 text-[11px] text-redup">Tidak ada barang di bawah batas minimum.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-1.5">
              {kritis.map((item) => {
                const aktif = terpilih === item.id;
                const habis = item.stok === 0;
                const warnaAtas = habis ? "#fb7185" : "#facc15";
                const warnaSisi = habis ? "#9f1239" : "#a16207";
                const warnaDepan = habis ? "#f43f5e" : "#eab308";
                const kode = inisialProduk(item.nama);
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={`${item.nama} — sisa ${item.stok} ${item.satuan}`}
                    aria-label={`Siapkan perintah restok ${item.nama}, sisa ${item.stok} ${item.satuan}`}
                    onClick={() => {
                      aturTerpilih(item.id);
                      pilihPerintah?.(`Cek stok ${item.nama} dan bandingkan harga Agen termurah`);
                    }}
                    className={`flex cursor-pointer flex-col items-center rounded-xl border p-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-aksen ${
                      aktif ? "border-aksen bg-aksen-muda" : "border-garis bg-permukaan hover:border-zinc-500"
                    }`}
                  >
                    <svg viewBox="0 0 44 44" className="size-8" aria-hidden="true">
                      <polygon points="8,16 22,22 22,36 8,30" fill={warnaDepan} stroke="#0b0b0c" strokeWidth="1" />
                      <polygon points="22,22 36,16 36,30 22,36" fill={warnaSisi} stroke="#0b0b0c" strokeWidth="1" />
                      <polygon points="22,10 36,16 22,22 8,16" fill={warnaAtas} stroke="#0b0b0c" strokeWidth="1" />
                    </svg>
                    <span className="mt-0.5 max-w-full truncate font-mono text-[10px] font-bold text-tinta">
                      {kode}
                    </span>
                    <span
                      className={`font-mono text-[10px] font-bold tabular-nums ${
                        habis ? "text-bahaya" : "text-aksen"
                      }`}
                    >
                      {item.stok}/{item.stok_minimum}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-center text-[11px] font-semibold text-redup">
              Ketuk kotak untuk isi perintah
            </p>
          </>
        )}
      </div>
    </div>
  );
}
