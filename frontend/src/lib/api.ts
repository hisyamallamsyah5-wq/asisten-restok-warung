import type { Produk } from "./types";

export async function api<T>(path: `/api/${string}`, init?: RequestInit): Promise<T> {
  if (process.env.NEXT_PUBLIC_PAKAI_MOCK === "1") {
    const metode = init?.method?.toUpperCase() ?? "GET";
    if (metode === "GET" && path === "/api/produk") {
      const { default: produk } = await import("../mock/produk.json");
      return (produk satisfies Produk[]) as T;
    }
    throw new Error("Data contoh untuk permintaan ini belum tersedia");
  }

  const respons = await fetch(path, { ...init, credentials: "include" });
  if (respons.ok) return respons.json();

  if (respons.status === 401 && typeof window !== "undefined") {
    const lokasi = window.location.pathname;
    if (lokasi === "/admin" || lokasi.startsWith("/admin/")) {
      window.location.replace("/login");
    }
  }

  const isi = (await respons.json().catch(() => null)) as { error?: unknown } | null;
  const pesan = typeof isi?.error === "string" ? isi.error : "Permintaan ke server gagal";
  throw new Error(pesan);
}
