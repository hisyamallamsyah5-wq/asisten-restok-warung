import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export function useDataAdmin<T>(path: `/api/${string}`) {
  const [data, aturData] = useState<T | null>(null);
  const [error, aturError] = useState("");
  const [percobaan, aturPercobaan] = useState(0);

  useEffect(() => {
    const muat = new AbortController();
    api<T>(path, { signal: muat.signal, cache: "no-store" })
      .then((hasil) => { if (!muat.signal.aborted) aturData(hasil); })
      .catch((gagal: unknown) => {
        if (!muat.signal.aborted) aturError(gagal instanceof Error ? gagal.message : "Gagal memuat data");
      });
    return () => muat.abort();
  }, [path, percobaan]);

  function muatUlang() {
    aturData(null);
    aturError("");
    aturPercobaan((jumlah) => jumlah + 1);
  }

  return { data, aturData, error, muatUlang };
}
