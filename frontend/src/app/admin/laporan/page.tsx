"use client";

import { useContext, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import PanggungAdmin from "@/components/admin/PanggungAdmin";
import StatusData from "@/components/admin/StatusData";
import { KonteksSesi } from "@/components/PembatasPeran";
import Muncul from "@/components/tampilan/Muncul";
import { IkonUnduh } from "@/components/tampilan/Ikon";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { formatHari, formatTanggalWIB } from "@/lib/format";
import type { Laporan, RingkasanLaporan } from "@/lib/types";
import gaya from "./Laporan.module.css";

function periode(laporan: RingkasanLaporan) {
  return `${formatHari(laporan.periode_mulai)} – ${formatHari(laporan.periode_selesai)}`;
}

function IsiLaporan({ id }: { id: string }) {
  const { data, error, muatUlang } = useDataAdmin<Laporan>(`/api/laporan/${encodeURIComponent(id)}`);
  const sesi = useContext(KonteksSesi);

  if (!data) return <StatusData error={error} cobaLagi={muatUlang} memuat="Memuat isi laporan…" />;

  return (
    <article className={`${gaya.cetak} kartu min-w-0 p-5 text-tinta sm:p-7`}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-garis pb-5">
        <div>
          <h2 className="font-judul text-2xl font-extrabold text-tinta">{periode(data)}</h2>
          {sesi?.nama_warung && <p className="mt-1 text-sm font-bold text-tinta">{sesi.nama_warung}</p>}
          <p className="mt-1 text-xs font-medium text-redup">
            Dibuat <time dateTime={data.dibuat_pada}>{formatTanggalWIB(data.dibuat_pada)} WIB</time>
          </p>
        </div>
        <button type="button" onClick={() => window.print()} className="tombol-utama print:hidden">
          <IkonUnduh className="size-4" />
          Unduh PDF
        </button>
      </header>
      {process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && (
        <p className="mt-4 rounded-xl bg-halus px-3.5 py-2 text-xs font-semibold text-redup">
          Contoh laporan dengan data sintetis.
        </p>
      )}
      <div className={gaya.isi}>
        <Markdown skipHtml disallowedElements={["img"]} remarkPlugins={[remarkGfm]} components={{
          h1: ({ children }) => <h3>{children}</h3>,
          h2: ({ children }) => <h3>{children}</h3>,
          h3: ({ children }) => <h4>{children}</h4>,
          table: ({ children }) => <div className={gaya.tabel}><table>{children}</table></div>,
        }}>{data.isi}</Markdown>
      </div>
    </article>
  );
}

export default function LaporanPage() {
  const { data, error, muatUlang } = useDataAdmin<RingkasanLaporan[]>("/api/laporan");
  const [pilihan, aturPilihan] = useState<string | null>(null);
  const terpilih = data?.find(({ id }) => id === pilihan) ?? data?.[0];

  return (
    <main className="min-w-0 space-y-5">
      <PanggungAdmin judul="Laporan" deskripsi="Pilih periode untuk membaca laporan penjualan dan menyimpannya sebagai PDF." varian="laporan" />
      {!data ? <StatusData error={error} cobaLagi={muatUlang} memuat="Memuat daftar laporan…" /> : terpilih ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(15rem,30%)_minmax(0,1fr)]">
          <Muncul as="section" gaya="kiri" aria-labelledby="daftar-laporan" className="kartu min-w-0 p-4 text-tinta sm:p-5">
            <h2 id="daftar-laporan" className="font-judul text-base font-extrabold">Daftar laporan</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {data.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={item.id === terpilih.id}
                    onClick={() => aturPilihan(item.id)}
                    className="min-h-14 w-full cursor-pointer rounded-xl border border-transparent px-3.5 py-2.5 text-left transition-colors hover:bg-halus focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen aria-pressed:border-aksen/45 aria-pressed:bg-aksen-muda"
                  >
                    <span className="block text-sm font-bold text-tinta">{periode(item)}</span>
                    <time dateTime={item.dibuat_pada} className="mt-0.5 block text-xs text-redup tabular-nums">
                      {formatTanggalWIB(item.dibuat_pada)} WIB
                    </time>
                  </button>
                </li>
              ))}
            </ul>
          </Muncul>
          <IsiLaporan key={terpilih.id} id={terpilih.id} />
        </div>
      ) : (
        <Muncul as="section" gaya="skala" className="kartu p-6 text-tinta">
          <h2 className="font-judul text-xl font-extrabold">Belum ada laporan</h2>
          <p className="mt-1 text-sm text-redup">Laporan yang tersimpan untuk warung ini akan muncul di sini.</p>
        </Muncul>
      )}
    </main>
  );
}
