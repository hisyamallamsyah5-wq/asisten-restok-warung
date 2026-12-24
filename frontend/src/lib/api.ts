export class ErrorApi extends Error {
  constructor(public readonly status: number, pesan: string) {
    super(pesan);
  }
}

async function responsApi(path: `/api/${string}`, init?: RequestInit): Promise<Response> {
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
  if (respons.ok) return respons;

  if (respons.status === 401 && typeof window !== "undefined") {
    const lokasi = window.location.pathname;
    if (/^\/(admin|kasir|agen|pengelola)(\/|$)/.test(lokasi)) {
      window.location.replace("/login");
    }
  }

  const isi = (await respons.json().catch(() => null)) as { error?: unknown } | null;
  const pesan = typeof isi?.error === "string" ? isi.error : "Permintaan ke server gagal";
  throw new ErrorApi(respons.status, pesan);
}

export async function api<T>(path: `/api/${string}`, init?: RequestInit): Promise<T> {
  return (await responsApi(path, init)).json();
}

export async function apiBerkas(path: `/api/${string}`): Promise<Blob> {
  return (await responsApi(path)).blob();
}
