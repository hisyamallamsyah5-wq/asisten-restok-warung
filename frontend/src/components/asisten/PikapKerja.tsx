"use client";

import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";

// Pikap isometrik mini (CSS + SVG inline saja) yang tampil hanya saat Asisten berstatus berjalan.
export default function PikapKerja() {
  const gerak = useBisaAnimasi();

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-4 overflow-hidden rounded-2xl border border-aksen/35 bg-[#12100a] px-4 py-3 text-sm"
    >
      <div className="relative h-14 w-28 shrink-0 overflow-hidden rounded-xl border border-garis bg-latar">
        {/* Marka jalan bergerak (CSS transform saja) */}
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 bottom-2 h-0.5 ${gerak ? "pikap-jalan" : ""}`}
          style={{
            backgroundImage: "repeating-linear-gradient(90deg, rgba(250,204,21,0.55) 0 10px, transparent 10px 20px)",
            width: "200%",
          }}
        />
        {/* Pikap isometrik bermuatan kardus */}
        <svg
          viewBox="0 0 112 56"
          aria-hidden="true"
          className={`relative z-10 h-full w-full ${gerak ? "pikap-goyang" : ""}`}
        >
          {/* Bayangan di jalan */}
          <ellipse cx="56" cy="46" rx="34" ry="4" fill="rgba(0,0,0,0.45)" />
          {/* Kardus muatan di bak belakang */}
          <g className={gerak ? "pikap-muatan" : ""}>
            <polygon points="24,20 38,14 48,19 34,25" fill="#fff8e7" stroke="#0a0a0c" strokeWidth="1" />
            <polygon points="24,20 34,25 34,34 24,29" fill="#dfd5bc" stroke="#0a0a0c" strokeWidth="1" />
            <polygon points="34,25 48,19 48,28 34,34" fill="#b5aa90" stroke="#0a0a0c" strokeWidth="1" />
            <polygon points="36,12 48,7 57,12 45,17" fill="#fde047" stroke="#0a0a0c" strokeWidth="1" />
            <polygon points="36,12 45,17 45,25 36,20" fill="#facc15" stroke="#0a0a0c" strokeWidth="1" />
            <polygon points="45,17 57,12 57,20 45,25" fill="#a16207" stroke="#0a0a0c" strokeWidth="1" />
          </g>
          {/* Bak pikap */}
          <rect x="20" y="29" width="44" height="11" rx="2" fill="#facc15" stroke="#0a0a0c" strokeWidth="1.2" />
          {/* Kabin depan */}
          <path d="M64 22 L80 22 L88 30 L88 40 L64 40 Z" fill="#facc15" stroke="#0a0a0c" strokeWidth="1.2" />
          {/* Kaca kabin */}
          <path d="M68 24 L78 24 L83 30 L68 30 Z" fill="#1d1d21" stroke="#0a0a0c" strokeWidth="1" />
          {/* Lampu depan */}
          <rect x="86" y="33" width="3" height="4" rx="1" fill="#fff8e7" />
          {/* Roda */}
          <circle cx="34" cy="41" r="6" fill="#141416" stroke="#f4f4f5" strokeWidth="1.5" />
          <circle cx="34" cy="41" r="2" fill="#facc15" />
          <circle cx="76" cy="41" r="6" fill="#141416" stroke="#f4f4f5" strokeWidth="1.5" />
          <circle cx="76" cy="41" r="2" fill="#facc15" />
        </svg>
      </div>
      <div className="min-w-0">
        <p className="font-judul text-sm font-extrabold text-aksen">Asisten sedang menyiapkan data</p>
        <p className="mt-0.5 text-xs text-redup">
          Memeriksa stok warung dan membandingkan harga plus ongkir dari Agen…
        </p>
      </div>
    </div>
  );
}
