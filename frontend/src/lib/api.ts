export class ErrorApi extends Error {
  constructor(public readonly status: number, pesan: string) {
    super(pesan);
  }
}

export async function api<T>(path: `/api/${string}`, init?: RequestInit): Promise<T> {
  let respons: Response;
  if (process.env.NEXT_PUBLIC_PAKAI_MOCK === "1") {
    const { responsMock } = await import("../mock/api");
    respons = await responsMock(path, init);
  } else {
    try {
      respons = await fetch(path, { ...init, credentials: "include" });
    } catch (error) {
      if (init?.signal?.aborted) throw error;
      throw new Error("Tidak bisa terhubung ke server. Coba lagi.");
    }
  }
  if (respons.ok) return respons.json();

  if (respons.status === 401 && typeof window !== "undefined") {
    const lokasi = window.location.pathname;
    if (lokasi === "/admin" || lokasi.startsWith("/admin/") || lokasi === "/kasir" || lokasi === "/kasir/") {
      window.location.replace("/login");
    }
  }

  const isi = (await respons.json().catch(() => null)) as { error?: unknown } | null;
  const pesan = typeof isi?.error === "string" ? isi.error : "Permintaan ke server gagal";
  throw new ErrorApi(respons.status, pesan);
}
