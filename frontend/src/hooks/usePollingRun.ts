import { useEffect, useState } from "react";
import { api, ErrorApi } from "@/lib/api";
import type { HasilRun } from "@/lib/asisten";

type Pembacaan = { runId: string; putaran: number; hasil: HasilRun | null; error: string };

export function usePollingRun(
  runId: string | null,
  putaran = 0,
  aksiSebelumnya: string | null = null,
  urutanSebelumnya: number | null = null,
  diaktifkan = true,
) {
  const [pembacaan, aturPembacaan] = useState<Pembacaan | null>(null);

  useEffect(() => {
    if (!runId || !diaktifkan) return;
    const kontrol = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let percobaanAwal = 0;

    async function baca(id: string) {
      try {
        const hasil = await api<HasilRun>(`/api/agen/run/${encodeURIComponent(id)}`, {
          cache: "no-store",
          signal: kontrol.signal,
        });
        if (kontrol.signal.aborted) return;

        // Keputusan sudah diterima, tetapi run lama bisa terbaca sebelum agen lanjut.
        const aksiLama = aksiSebelumnya && hasil.status === "menunggu_persetujuan" && hasil.aksi?.id === aksiSebelumnya;
        const riwayatLama = urutanSebelumnya !== null && hasil.status === "selesai" &&
          !hasil.langkah.some((item) => item.urutan > urutanSebelumnya);
        if (aksiLama || riwayatLama) {
          if (percobaanAwal++ < 10) {
            timer = setTimeout(() => baca(id), 1000);
            return;
          }
          throw new Error("Kelanjutan Asisten belum tersedia. Coba muat ulang status.");
        }

        aturPembacaan({ runId: id, putaran, hasil, error: "" });
        if (hasil.status === "berjalan") timer = setTimeout(() => baca(id), 1000);
      } catch (gagal) {
        if (kontrol.signal.aborted) return;
        // GET pertama bisa tiba sebelum POST selesai membuat run.
        if (gagal instanceof ErrorApi && gagal.status === 404 && percobaanAwal++ < 5) {
          timer = setTimeout(() => baca(id), 1000);
          return;
        }
        const error = gagal instanceof Error ? gagal.message : "Gagal membaca status Asisten";
        aturPembacaan((lama) => ({ runId: id, putaran, hasil: lama?.runId === id ? lama.hasil : null, error }));
      }
    }

    void baca(runId);
    return () => {
      kontrol.abort();
      clearTimeout(timer);
    };
  }, [runId, putaran, aksiSebelumnya, urutanSebelumnya, diaktifkan]);

  const sekarang = pembacaan?.runId === runId ? pembacaan : null;
  const pembacaanAktif = sekarang?.putaran === putaran;
  return {
    status: sekarang?.hasil?.status ?? null,
    langkah: sekarang?.hasil?.langkah ?? [],
    aksi: sekarang?.hasil?.aksi ?? null,
    error: pembacaanAktif ? sekarang?.error ?? "" : "",
    menungguStatus: Boolean(runId && diaktifkan && !pembacaanAktif),
  };
}
