"use client";

import Link from "next/link";
import PanggungAdmin from "@/components/admin/PanggungAdmin";
import StatusData from "@/components/admin/StatusData";
import Muncul from "@/components/tampilan/Muncul";
import { IkonAsisten } from "@/components/tampilan/Ikon";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { formatTanggalWIB } from "@/lib/format";
import type { RingkasanRun, StatusRun } from "@/lib/types";

const labelStatus: Record<StatusRun, { teks: string; warna: string }> = {
  berjalan: { teks: "Berjalan", warna: "bg-halus text-tinta" },
  menunggu_persetujuan: { teks: "Menunggu persetujuan", warna: "bg-aksen text-di-aksen" },
  selesai: { teks: "Selesai", warna: "bg-aksen-muda text-aksen" },
  gagal: { teks: "Gagal", warna: "bg-bahaya-latar text-bahaya" },
};

export default function RiwayatPage() {
  const { data, error, muatUlang } = useDataAdmin<RingkasanRun[]>("/api/agen/run");

  return (
    <main className="min-w-0 space-y-5">
      <PanggungAdmin judul="Riwayat" deskripsi="Lihat perintah ke Asisten, statusnya, dan keputusan persetujuan terakhir untuk tiap perintah." varian="riwayat" />
      {!data ? <StatusData error={error} cobaLagi={muatUlang} memuat="Memuat riwayat Asisten…" /> : data.length ? (
        <Muncul gaya="naik" className="kartu overflow-hidden text-tinta">
          <table role="table" className="w-full text-left text-sm">
            <caption className="border-b border-garis px-5 py-4 text-left font-judul text-base font-extrabold text-tinta sm:px-6">
              Aktivitas Asisten
            </caption>
            <thead role="rowgroup" className="sr-only bg-halus text-redup md:not-sr-only md:table-header-group">
              <tr role="row">
                <th scope="col" className="px-6 py-3 font-bold">Perintah</th>
                <th scope="col" className="px-3 py-3 font-bold">Waktu (WIB)</th>
                <th scope="col" className="px-3 py-3 font-bold">Status</th>
                <th scope="col" className="px-6 py-3 font-bold">Keputusan</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="block divide-y divide-garis md:table-row-group">
              {data.map((item) => {
                const status = labelStatus[item.status];
                return (
                  <tr key={item.id} role="row" className="grid min-w-0 grid-cols-2 gap-2 px-5 py-4 transition-colors hover:bg-halus/55 md:table-row">
                    <th scope="row" role="rowheader" className="col-span-2 font-bold text-tinta wrap-anywhere md:w-2/5 md:px-6 md:py-4">
                      {item.perintah}
                    </th>
                    <td role="cell" className="col-span-2 text-redup tabular-nums md:px-3 md:py-4">
                      <time dateTime={item.dibuat_pada}>{formatTanggalWIB(item.dibuat_pada)}</time>
                      <span className="md:hidden"> WIB</span>
                    </td>
                    <td role="cell" className="md:px-3 md:py-4">
                      <span aria-hidden="true" className="mb-1 block text-xs font-medium text-redup md:hidden">Status</span>
                      <span className={`inline-block rounded-lg px-2.5 py-1 text-xs font-bold ${status.warna}`}>{status.teks}</span>
                    </td>
                    <td role="cell" className="font-semibold md:px-6 md:py-4">
                      <span aria-hidden="true" className="mb-1 block text-xs font-medium text-redup md:hidden">Keputusan</span>
                      <span className={item.keputusan === "disetujui" ? "text-aksen" : item.keputusan === "ditolak" ? "text-bahaya" : "text-redup"}>
                        {item.keputusan === "disetujui" ? "Disetujui" : item.keputusan === "ditolak" ? "Ditolak" : "Belum ada"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Muncul>
      ) : (
        <Muncul as="section" gaya="skala" className="kartu p-6 text-tinta">
          <h2 className="font-judul text-xl font-extrabold">Belum ada aktivitas Asisten</h2>
          <p className="mt-1 text-sm text-redup">Jalankan perintah di Asisten untuk mulai mengisi riwayat.</p>
          <Link href="/admin/asisten" className="tombol-utama mt-4">
            <IkonAsisten className="size-4" />
            Buka Asisten
          </Link>
        </Muncul>
      )}
    </main>
  );
}
