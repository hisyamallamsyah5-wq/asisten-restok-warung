import { useSyncExternalStore } from "react";

// Animasi gulir hanya aktif di browser yang punya IntersectionObserver dan tidak meminta gerak dikurangi.
// Di server dan di jsdom (tes) nilainya false, jadi konten selalu tampil tanpa menunggu animasi.
const kueri = "(prefers-reduced-motion: reduce)";

function langganan(berubah: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const media = window.matchMedia(kueri);
  media.addEventListener("change", berubah);
  return () => media.removeEventListener("change", berubah);
}

function nilaiKlien() {
  if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") return false;
  return !(window.matchMedia?.(kueri).matches ?? false);
}

export function useBisaAnimasi() {
  return useSyncExternalStore(langganan, nilaiKlien, () => false);
}
