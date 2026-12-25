import type { SVGProps } from "react";

// Ikon SVG seragam (tanpa emoji, satu bobot garis) untuk seluruh aplikasi.
type Properti = SVGProps<SVGSVGElement>;

function Svg({ children, className = "size-5 shrink-0", ...lain }: Properti) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...lain}
    >
      {children}
    </svg>
  );
}

export function IkonDasbor(p: Properti) {
  return <Svg {...p}><rect x="3" y="3" width="8" height="9" rx="2" /><rect x="13" y="3" width="8" height="5" rx="2" /><rect x="13" y="10" width="8" height="11" rx="2" /><rect x="3" y="14" width="8" height="7" rx="2" /></Svg>;
}

export function IkonProduk(p: Properti) {
  return <Svg {...p}><path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" /><path d="M4 7.5 12 12l8-4.5" /><path d="M12 12v9" /></Svg>;
}

export function IkonAgen(p: Properti) {
  return <Svg {...p}><path d="M3 7h11v9H3z" /><path d="M14 10h4l3 3v3h-7z" /><circle cx="7.5" cy="17.5" r="2" /><circle cx="17.5" cy="17.5" r="2" /></Svg>;
}

export function IkonAsisten(p: Properti) {
  return <Svg {...p}><rect x="5" y="4" width="14" height="17" rx="2.5" /><path d="M9 4.5V3h6v1.5" /><path d="m9 11 2 2 4-4" /><path d="M9 16h6" /></Svg>;
}

export function IkonLaporan(p: Properti) {
  return <Svg {...p}><path d="M4 19h16" /><rect x="6" y="11" width="3" height="8" rx="1" /><rect x="11" y="6" width="3" height="13" rx="1" /><rect x="16" y="9" width="3" height="10" rx="1" /></Svg>;
}

export function IkonRiwayat(p: Properti) {
  return <Svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5v4.8l3.2 2" /></Svg>;
}

export function IkonKasir(p: Properti) {
  return <Svg {...p}><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3 10h18" /><path d="M7 15h3" /><path d="M15 15h2" /></Svg>;
}

export function IkonKeluar(p: Properti) {
  return <Svg {...p}><path d="M10 17l5-5-5-5" /><path d="M15 12H4" /><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /></Svg>;
}

export function IkonCari(p: Properti) {
  return <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>;
}

export function IkonKeranjang(p: Properti) {
  return <Svg {...p}><path d="M3 5h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.4-1.1L20.5 8H6.2" /><circle cx="9.5" cy="20" r="1.4" /><circle cx="17" cy="20" r="1.4" /></Svg>;
}

export function IkonCentang(p: Properti) {
  return <Svg {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>;
}

export function IkonPeringatan(p: Properti) {
  return <Svg {...p}><path d="M12 4 3.5 19h17L12 4Z" /><path d="M12 10v4" /><path d="M12 17h.01" /></Svg>;
}

export function IkonPanahKanan(p: Properti) {
  return <Svg {...p}><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></Svg>;
}

export function IkonUnduh(p: Properti) {
  return <Svg {...p}><path d="M12 4v11" /><path d="m7.5 11.5 4.5 4.5 4.5-4.5" /><path d="M4 19h16" /></Svg>;
}

export function IkonTambah(p: Properti) {
  return <Svg {...p}><path d="M12 5v14" /><path d="M5 12h14" /></Svg>;
}

export function IkonKurang(p: Properti) {
  return <Svg {...p}><path d="M5 12h14" /></Svg>;
}

export function IkonStruk(p: Properti) {
  return <Svg {...p}><path d="M6 3h12v18l-2.5-1.6L13 21l-2.5-1.6L8 21l-2-1.6V3Z" /><path d="M9 8h6" /><path d="M9 12h6" /><path d="M9 16h3.5" /></Svg>;
}

export function IkonFoto(p: Properti) {
  return <Svg {...p}><rect x="3" y="5" width="18" height="14" rx="2.5" /><circle cx="9" cy="10" r="1.6" /><path d="m21 15-4.5-4.5L9 18" /></Svg>;
}

export function IkonWarung(p: Properti) {
  return <Svg {...p}><path d="M4 10h16l-1.5-5H5.5L4 10Z" /><path d="M5 10v9h14v-9" /><path d="M9.5 19v-5h5v5" /></Svg>;
}

export function IkonUlang(p: Properti) {
  return <Svg {...p}><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></Svg>;
}

export function IkonPutar(p: Properti) {
  return <Svg {...p}><path d="M4 12a8 8 0 0 1 14.5-4.6" /><path d="M18.5 3.5v4h-4" /><path d="M20 12a8 8 0 0 1-14.5 4.6" /><path d="M5.5 20.5v-4h4" /></Svg>;
}
