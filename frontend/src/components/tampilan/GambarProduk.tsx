"use client";

import { useContext, useSyncExternalStore } from "react";
import { KonteksSesi } from "@/components/PembatasPeran";
import { IkonProduk } from "@/components/tampilan/Ikon";
import { bacaFotoUntukBarang, inisialProduk, langgananFotoProduk } from "@/lib/gambar";

// Menampilkan foto produk unggahan pemilik warung.
// Jika belum ada foto, tampilkan monogram tipografi bersih (tag span agar valid di dalam <p>).
export default function GambarProduk({
  nama,
  kategori,
  kunci,
  fotoUrl,
  ukuran = 160,
  className = "",
}: {
  nama: string;
  kategori: string;
  kunci?: string | null;
  fotoUrl?: string | null;
  ukuran?: number;
  className?: string;
}) {
  const sesi = useContext(KonteksSesi);
  const warungId = sesi?.warung_id ?? null;

  const fotoTersimpan = useSyncExternalStore(
    langgananFotoProduk,
    () => (fotoUrl ? fotoUrl : bacaFotoUntukBarang(kunci, nama, warungId)),
    () => fotoUrl ?? null,
  );

  const kompak = ukuran <= 56;
  const gayaUkuran = className.includes("w-full") ? undefined : { width: ukuran, height: ukuran };

  if (fotoTersimpan) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={fotoTersimpan}
        alt=""
        width={ukuran}
        height={ukuran}
        style={gayaUkuran}
        className={`shrink-0 object-cover ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={gayaUkuran}
      className={`relative inline-grid shrink-0 place-items-center overflow-hidden border border-garis bg-halus text-tinta select-none ${className}`}
    >
      {kompak ? (
        <span className="font-judul text-xs font-extrabold tracking-tight text-aksen">
          {inisialProduk(nama)}
        </span>
      ) : (
        <span className="flex flex-col items-center justify-center gap-1.5 px-3 text-center">
          <span className="font-judul text-3xl font-extrabold tracking-tight text-aksen">
            {inisialProduk(nama)}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-redup">
            <IkonProduk className="size-3.5" />
            {kategori || "Produk"}
          </span>
        </span>
      )}
    </span>
  );
}
