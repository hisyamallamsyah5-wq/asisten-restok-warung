"use client";

import { createContext, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import StatusData from "@/components/admin/StatusData";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { tujuanPeran } from "@/lib/sesi";
import type { Peran, Sesi } from "@/lib/types";

export const KonteksSesi = createContext<Sesi | null>(null);

export default function PembatasPeran({ peran, children }: { peran: Peran; children: ReactNode }) {
  const { data: sesi, error, muatUlang } = useDataAdmin<Sesi>("/api/auth/saya");
  const router = useRouter();

  useEffect(() => {
    if (sesi && sesi.peran !== peran) router.replace(tujuanPeran[sesi.peran]);
  }, [sesi, peran, router]);

  if (sesi?.peran !== peran) {
    return (
      <main className="min-h-dvh bg-latar p-5 font-warung text-tinta">
        <div className="mx-auto max-w-xl">
          <StatusData error={error} cobaLagi={muatUlang} memuat={sesi ? "Mengalihkan ke halaman akun…" : "Memeriksa sesi…"} />
        </div>
      </main>
    );
  }

  return <KonteksSesi.Provider value={sesi} key={sesi.warung_id ?? sesi.email}>{children}</KonteksSesi.Provider>;
}
