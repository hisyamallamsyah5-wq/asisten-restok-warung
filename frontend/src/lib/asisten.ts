import type { AksiTertunda, LangkahAgen, StatusRun } from "./types";

export type HasilRun = { status: StatusRun; langkah: LangkahAgen[]; aksi: AksiTertunda | null };

export const perintahStok = "Cek stok sekarang";
export const perintahBelanja = "Siapkan belanja stok minggu ini, budget 2 juta";
export const perintahHarga = "Ubah harga jual Telur Ayam";

export function objek(nilai: unknown): Record<string, unknown> | null {
  return typeof nilai === "object" && nilai !== null && !Array.isArray(nilai)
    ? nilai as Record<string, unknown>
    : null;
}
