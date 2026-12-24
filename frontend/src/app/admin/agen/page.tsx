"use client";

import { useState } from "react";
import { HasilSimpan, input, JudulHalaman, judulBagian, panel, utama } from "@/components/admin/KontrolForm";
import StatusData from "@/components/admin/StatusData";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { useSimpan } from "@/hooks/useSimpan";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import type { KatalogBarang, Penawaran, PenyalurRingkas } from "@/lib/types";

function Perbandingan({ katalog }: { katalog: KatalogBarang[] }) {
  const { simpan, sibuk, hasil, bersihkan } = useSimpan();
  const [hasilBanding, aturHasil] = useState<{ jumlah: number; daftar: Penawaran[] } | null>(null);
  function bersihkanHasil() {
    aturHasil(null);
    bersihkan();
  }
  return (
    <section className={panel + " space-y-4"}>
      <h2 className={judulBagian}>Bandingkan harga</h2>
      <form onChange={bersihkanHasil} onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const katalog_id = String(form.get("katalog_id"));
        const jumlah = Number(form.get("jumlah"));
        void simpan(async () => {
          const daftar = await api<Penawaran[]>("/api/penyalur/banding", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ barang: [{ katalog_id, jumlah }] }),
          });
          aturHasil({ daftar, jumlah });
        });
      }}>
        <fieldset disabled={sibuk} className="grid items-end gap-3 text-sm font-bold sm:grid-cols-[minmax(0,1fr)_8rem_auto]">
          <label>Barang katalog
            <select name="katalog_id" defaultValue="" required className={input}>
              <option value="">Pilih barang</option>
              {katalog.map((item) => <option key={item.id} value={item.id}>{item.nama} · {item.satuan}</option>)}
            </select>
          </label>
          <label>Jumlah<input name="jumlah" className={input} type="number" min="1" step="1" defaultValue={1} required /></label>
          <button type="submit" className={utama}>{sibuk ? "Membandingkan…" : "Bandingkan"}</button>
        </fieldset>
      </form>
      <HasilSimpan hasil={hasil} />
      {hasilBanding && (
        <div aria-live="polite">
          {!hasilBanding.daftar.length && <p className="text-redup">Belum ada penawaran untuk barang ini.</p>}
          <ul className="divide-y divide-garis">
            {hasilBanding.daftar.map((penawaran) => {
              const item = penawaran.items[0];
              return (
                <li key={penawaran.penyalur_id} className="flex flex-wrap items-start justify-between gap-2 py-4 text-sm">
                  <div className="min-w-0 wrap-anywhere">
                    <p className="font-bold">{penawaran.nama_penyalur}</p>
                    {item ? <>
                      <p className="mt-1 text-redup">{item.jumlah_pesan} {item.satuan} × {formatRupiah(item.harga)} + ongkir {formatRupiah(penawaran.ongkir)}</p>
                      {item.jumlah_pesan > hasilBanding.jumlah && <p className="mt-1 text-aksen">Minimal pesanan {item.minimal_order} {item.satuan}. Jumlah disesuaikan.</p>}
                    </> : <p className="text-redup">Barang tidak tersedia</p>}
                  </div>
                  {item && <p className="font-judul text-xl font-bold text-aksen tabular-nums">{formatRupiah(penawaran.total)}</p>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

export default function AgenWarungPage() {
  const agen = useDataAdmin<PenyalurRingkas[]>("/api/penyalur");
  const katalog = useDataAdmin<KatalogBarang[]>("/api/katalog");
  return (
    <main className="space-y-5">
      <JudulHalaman judul="Agen" deskripsi="Bandingkan total belanja termasuk ongkir dari Agen terverifikasi yang melayani wilayah warung." />
      {!katalog.data ? <StatusData error={katalog.error} cobaLagi={katalog.muatUlang} memuat="Memuat katalog…" />
        : katalog.data.length ? <Perbandingan katalog={katalog.data} /> : <p className={panel}>Belum ada barang di katalog.</p>}
      {!agen.data ? <StatusData error={agen.error} cobaLagi={agen.muatUlang} memuat="Memuat Agen…" /> : (
        <section className={panel}>
          <h2 className={judulBagian}>Agen di wilayah warung</h2>
          {!agen.data.length && <p className="mt-3 text-redup">Belum ada Agen terverifikasi yang melayani wilayah ini.</p>}
          <ul className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {agen.data.map((item) => (
              <li key={item.id} className="rounded-xl bg-halus p-4 text-sm wrap-anywhere">
                <p className="font-bold">{item.nama}</p>
                <p className="mt-1 text-aksen">Ongkir {formatRupiah(item.ongkir)}</p>
                <p className="mt-3 text-redup">{item.alamat}</p>
                <p className="mt-1">{item.telepon}</p><p>{item.email}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
