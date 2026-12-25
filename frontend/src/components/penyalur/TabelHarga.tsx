"use client";

import GambarProduk from "@/components/tampilan/GambarProduk";

import { useState } from "react";
import { HasilSimpan, input, judulBagian, panel, sekunder, utama } from "@/components/admin/KontrolForm";
import StatusData from "@/components/admin/StatusData";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { useSimpan } from "@/hooks/useSimpan";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import type { HargaPenyalur, KatalogBarang } from "@/lib/types";
import UnggahHarga from "./UnggahHarga";

export default function TabelHarga() {
  const harga = useDataAdmin<HargaPenyalur[]>("/api/penyalur/saya/harga");
  const katalog = useDataAdmin<KatalogBarang[]>("/api/katalog");
  const [edit, aturEdit] = useState<HargaPenyalur | "baru" | null>(null);
  const [hapus, aturHapus] = useState<HargaPenyalur | null>(null);
  const { simpan, sibuk, hasil, bersihkan } = useSimpan();
  if (!katalog.data) return <StatusData error={katalog.error} cobaLagi={katalog.muatUlang} memuat="Memuat katalog…" />;
  const aktif = new Set(katalog.data.map(({ id }) => id));
  const pilihan = katalog.data.filter(({ id }) => !harga.data?.some((item) => item.katalog_id === id));
  const barangEdit = edit && edit !== "baru" ? edit : null;

  function buka(nilai: typeof edit) {
    aturHapus(null);
    aturEdit(nilai);
    bersihkan();
  }

  return (
    <>
    <UnggahHarga katalog={katalog.data} setelahSimpan={harga.muatUlang} />
    {!harga.data ? <StatusData error={harga.error} cobaLagi={harga.muatUlang} memuat="Memuat harga barang…" /> : (
    <section className={panel + " space-y-4"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={judulBagian}>Daftar harga usaha</h2>
        <button type="button" className={utama} disabled={sibuk || !pilihan.length} onClick={() => buka("baru")}>Tambah harga</button>
      </div>
      <HasilSimpan hasil={hasil} />
      {edit && (
        <form key={barangEdit?.katalog_id ?? "baru"} className="rounded-xl border border-garis bg-latar p-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const id = barangEdit?.katalog_id ?? String(form.get("katalog_id") ?? "");
            const isi = { harga: Number(form.get("harga")), minimal_order: Number(form.get("minimal_order")) };
            void simpan(async () => {
              const data = await api<HargaPenyalur>(`/api/penyalur/saya/harga/${encodeURIComponent(id)}`, {
                method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(isi),
              });
              harga.aturData((lama) => [...(lama ?? []).filter((item) => item.katalog_id !== id), data]);
              aturEdit(null);
            }, "Harga barang disimpan.");
          }}>
          <fieldset disabled={sibuk} className="grid gap-3 text-sm font-semibold sm:grid-cols-3">
            {barangEdit ? <p className="self-center font-bold">{barangEdit.nama} · {barangEdit.satuan}</p> : (
              <label>Barang katalog<select name="katalog_id" defaultValue="" required className={input}>
                <option value="">Pilih barang</option>
                {pilihan.map(({ id, nama, satuan }) => <option key={id} value={id}>{nama} · {satuan}</option>)}
              </select></label>
            )}
            <label>Harga (Rp)<input name="harga" type="number" min={1} step={1} defaultValue={barangEdit?.harga} required className={input} /></label>
            <label>Minimal pesanan<input name="minimal_order" type="number" min={1} step={1} defaultValue={barangEdit?.minimal_order ?? 1} required className={input} /></label>
            <div className="flex flex-wrap gap-2 sm:col-span-3">
              <button type="submit" className={utama}>{sibuk ? "Menyimpan…" : "Simpan harga"}</button>
              <button type="button" className={sekunder} onClick={() => buka(null)}>Batal</button>
            </div>
          </fieldset>
        </form>
      )}
      {hapus && <div className="rounded-xl border border-rose-900 bg-bahaya-latar p-3 text-sm text-bahaya">
        <p>Hapus harga {hapus.nama} dari daftar penawaran?</p>
        <div className="mt-2 flex gap-2">
          <button type="button" className={utama} disabled={sibuk} onClick={() => simpan(async () => {
            await api(`/api/penyalur/saya/harga/${encodeURIComponent(hapus.katalog_id)}`, { method: "DELETE" });
            harga.aturData((lama) => lama?.filter((item) => item.katalog_id !== hapus.katalog_id) ?? []);
            aturHapus(null);
          }, "Harga barang dihapus.")}>Ya, hapus harga</button>
          <button type="button" className={sekunder} disabled={sibuk} onClick={() => aturHapus(null)}>Batal</button>
        </div>
      </div>}
      {!harga.data.length && <p className="text-sm text-redup">Belum ada harga barang.</p>}
      <table className="w-full text-left text-sm" aria-label="Daftar harga usaha">
        <thead className="sr-only sm:not-sr-only">
          <tr className="text-redup">
            <th scope="col" className="pb-2">Barang</th>
            <th scope="col" className="pb-2">Harga dan minimal pesanan</th>
            <th scope="col" className="pb-2">Tindakan</th>
          </tr>
        </thead>
        <tbody className="block divide-y divide-garis sm:table-row-group">
        {[...harga.data].sort((a, b) => a.nama.localeCompare(b.nama, "id")).map((item) => (
          <tr key={item.katalog_id} className="grid gap-2 py-3 sm:table-row">
            <th scope="row" className="font-bold wrap-anywhere sm:py-3 sm:pr-3"><div className="flex items-center gap-3"><GambarProduk nama={item.nama} kategori="" ukuran={48} className="rounded-xl" />{item.nama}</div></th>
            <td className="tabular-nums sm:py-3 sm:pr-3">{formatRupiah(item.harga)}/{item.satuan}<span className="block text-xs text-redup">Min. {item.minimal_order} {item.satuan}</span></td>
            <td className="sm:py-3"><div className="flex flex-wrap gap-2">
              <button type="button" className={sekunder} disabled={sibuk || !aktif.has(item.katalog_id)} onClick={() => buka(item)} aria-label={"Ubah harga " + item.nama}>Ubah</button>
              <button type="button" className={sekunder} disabled={sibuk} onClick={() => { buka(null); aturHapus(item); }} aria-label={"Hapus harga " + item.nama}>Hapus</button>
            </div></td>
          </tr>
        ))}
        </tbody>
      </table>
    </section>
    )}
    </>
  );
}
