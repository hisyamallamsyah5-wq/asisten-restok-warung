"use client";

import { IkonAgen } from "@/components/tampilan/Ikon";
import GambarProduk from "@/components/tampilan/GambarProduk";
import Muncul from "@/components/tampilan/Muncul";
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
    <Muncul as="section" gaya="naik" className={panel + " space-y-4"}>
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
            {hasilBanding.daftar.map((penawaran, urutan) => {
              const item = penawaran.items[0];
              const termurah = urutan === 0 && !penawaran.tidak_tersedia.length && Boolean(item);
              return (
                <li
                  key={penawaran.penyalur_id}
                  className={`my-3 flex flex-wrap items-start justify-between gap-3 rounded-2xl border p-4 text-sm ${
                    termurah
                      ? "-translate-y-1 border-aksen bg-aksen-muda shadow-[0_4px_0_rgba(250,204,21,0.28),0_14px_28px_rgba(0,0,0,0.55)]"
                      : "border-garis bg-latar"
                  }`}
                >
                  {item && <GambarProduk kunci={item.katalog_id} nama={item.nama} kategori="" ukuran={56} className="rounded-xl" />}
                  <div className="min-w-0 flex-1 wrap-anywhere">
                    <p className="font-judul text-lg font-bold">{penawaran.nama_penyalur}</p>
                    {urutan === 0 && item && !penawaran.tidak_tersedia.length && <span className="mt-1 inline-block rounded-full bg-aksen px-2.5 py-1 text-xs font-extrabold text-latar">Termurah dan lengkap</span>}
                    {urutan > 0 && item && !penawaran.tidak_tersedia.length && <span className="text-xs font-bold text-sukses">Lengkap</span>}
                    {item ? <>
                      <p className="mt-1 text-redup">{item.jumlah_pesan} {item.satuan} × {formatRupiah(item.harga)} + ongkir {formatRupiah(penawaran.ongkir)}</p>
                      {item.jumlah_pesan > hasilBanding.jumlah && <p className="mt-1 text-aksen">Minimal pesanan {item.minimal_order} {item.satuan}. Jumlah disesuaikan.</p>}
                    </> : <p className="text-redup">Barang tidak tersedia</p>}
                  </div>
                  {item && <p className="font-judul text-2xl font-extrabold text-aksen tabular-nums">{formatRupiah(penawaran.total)}</p>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Muncul>
  );
}

export default function AgenWarungPage() {
  const [cari, aturCari] = useState("");
  const agen = useDataAdmin<PenyalurRingkas[]>("/api/penyalur");
  const katalog = useDataAdmin<KatalogBarang[]>("/api/katalog");
  const ongkirTerendah = agen.data && agen.data.length > 0
    ? Math.min(...agen.data.map((item) => item.ongkir))
    : null;
  return (
    <main className="space-y-5">
      <JudulHalaman judul="Agen" deskripsi="Bandingkan total belanja termasuk ongkir dari Agen terverifikasi yang melayani wilayah warung." />
      {!katalog.data ? <StatusData error={katalog.error} cobaLagi={katalog.muatUlang} memuat="Memuat katalog…" />
        : katalog.data.length ? <Perbandingan katalog={katalog.data} /> : <p className={panel}>Belum ada barang di katalog.</p>}
      {!agen.data ? <StatusData error={agen.error} cobaLagi={agen.muatUlang} memuat="Memuat Agen…" /> : (
        <Muncul as="section" gaya="naik" className={panel}>
          <h2 className={judulBagian}>Agen di wilayah warung</h2>
          <label className="sr-only" htmlFor="cari-agen">Cari Agen</label>
          <input id="cari-agen" type="search" placeholder="Cari Agen" value={cari} onChange={(event) => aturCari(event.target.value)} className="kolom mt-4" />
          {!agen.data.length && <p className="mt-3 text-redup">Belum ada Agen terverifikasi yang melayani wilayah ini.</p>}
          <ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {agen.data.filter((item) => item.nama.toLocaleLowerCase("id-ID").includes(cari.trim().toLocaleLowerCase("id-ID"))).map((item) => {
              const palingHemat = ongkirTerendah !== null && item.ongkir === ongkirTerendah && agen.data!.length > 1;
              return (
                <li
                  key={item.id}
                  className={`rounded-xl border p-4 text-sm wrap-anywhere ${
                    palingHemat
                      ? "-translate-y-1 border-aksen/70 bg-[#18150c] shadow-[0_4px_0_rgba(250,204,21,0.22),0_14px_24px_rgba(0,0,0,0.48)]"
                      : "border-garis bg-halus"
                  }`}
                >
                  <div className="mb-3 flex items-center gap-3">
                    <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-xl border border-garis bg-permukaan text-aksen">
                      <IkonAgen className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-judul text-base font-extrabold">{item.nama}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <p className="text-xs font-bold text-sukses">Terverifikasi</p>
                        {palingHemat && (
                          <span className="rounded-full bg-aksen px-2 py-0.5 text-[10px] font-extrabold text-di-aksen">
                            Ongkir terendah
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <p className="mt-1 font-semibold text-aksen">Ongkir {formatRupiah(item.ongkir)}</p>
                  <p className="mt-3 text-redup">{item.alamat}</p>
                  <p className="mt-1">{item.telepon}</p><p>{item.email}</p>
                </li>
              );
            })}
          </ul>
          {agen.data.length > 0 && !agen.data.some((item) => item.nama.toLocaleLowerCase("id-ID").includes(cari.trim().toLocaleLowerCase("id-ID"))) && <p role="status" className="mt-3 text-redup">Agen tidak ditemukan.</p>}
        </Muncul>
      )}
    </main>
  );
}
