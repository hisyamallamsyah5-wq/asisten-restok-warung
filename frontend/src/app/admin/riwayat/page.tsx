"use client";

import Link from "next/link";
import PanggungAdmin from "@/components/admin/PanggungAdmin";
import StatusData from "@/components/admin/StatusData";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { formatTanggalWIB } from "@/lib/format";
import type { RingkasanRun, StatusRun } from "@/lib/types";

const labelStatus: Record<StatusRun, { teks: string; warna: string }> = {
  berjalan: { teks: "Berjalan", warna: "bg-blue-50 text-blue-900" },
  menunggu_persetujuan: { teks: "Menunggu persetujuan", warna: "bg-amber-100 text-amber-950" },
  selesai: { teks: "Selesai", warna: "bg-blue-100 text-blue-950" },
  gagal: { teks: "Gagal", warna: "bg-red-50 text-red-900" },
};

export default function RiwayatPage() {
  const { data, error, muatUlang } = useDataAdmin<RingkasanRun[]>("/api/agen/run");

  return (
    <main className="min-w-0 space-y-4 sm:space-y-5">
      <PanggungAdmin judul="Riwayat" deskripsi="Lihat perintah ke Asisten, statusnya, dan keputusan persetujuan terakhir untuk tiap perintah." varian="riwayat" />
      {!data ? <StatusData error={error} cobaLagi={muatUlang} memuat="Memuat riwayat Asisten…" /> : data.length ? (
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white text-blue-950">
          <table role="table" className="w-full text-left text-sm">
            <caption className="border-b border-stone-200 px-4 py-4 text-left font-judul text-lg font-bold sm:px-5">Aktivitas Asisten</caption>
            <thead role="rowgroup" className="sr-only bg-krem text-slate-800 md:not-sr-only md:table-header-group">
              <tr role="row">
                <th scope="col" className="px-5 py-3">Perintah</th>
                <th scope="col" className="px-3 py-3">Waktu (WIB)</th>
                <th scope="col" className="px-3 py-3">Status</th>
                <th scope="col" className="px-5 py-3">Keputusan</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="block divide-y divide-stone-200 md:table-row-group">
              {data.map((item) => {
                const status = labelStatus[item.status];
                return (
                  <tr key={item.id} role="row" className="grid min-w-0 grid-cols-2 gap-2 px-4 py-3 md:table-row">
                    <th scope="row" role="rowheader" className="col-span-2 font-bold wrap-anywhere md:w-2/5 md:px-5 md:py-4">{item.perintah}</th>
                    <td role="cell" className="col-span-2 text-slate-700 md:px-3 md:py-4">
                      <time dateTime={item.dibuat_pada}>{formatTanggalWIB(item.dibuat_pada)}</time>
                      <span className="md:hidden"> WIB</span>
                    </td>
                    <td role="cell" className="md:px-3 md:py-4">
                      <span aria-hidden="true" className="mb-1 block text-xs text-slate-700 md:hidden">Status</span>
                      <span className={`inline-block rounded-lg px-2 py-1 text-xs font-bold ${status.warna}`}>{status.teks}</span>
                    </td>
                    <td role="cell" className="md:px-5 md:py-4">
                      <span aria-hidden="true" className="mb-1 block text-xs text-slate-700 md:hidden">Keputusan</span>
                      {item.keputusan === "disetujui" ? "Disetujui" : item.keputusan === "ditolak" ? "Ditolak" : "Belum ada"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <section className="rounded-2xl border border-stone-200 bg-white p-5 text-blue-950">
          <h2 className="font-judul text-xl font-bold">Belum ada aktivitas Asisten</h2>
          <p className="mt-1 text-sm text-slate-700">Jalankan perintah di Asisten untuk mulai mengisi riwayat.</p>
          <Link href="/admin/asisten" className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-blue-900 px-4 text-sm font-bold text-white hover:bg-blue-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
            Buka Asisten
          </Link>
        </section>
      )}
    </main>
  );
}
