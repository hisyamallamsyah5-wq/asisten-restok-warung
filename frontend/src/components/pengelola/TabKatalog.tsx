import GambarProduk from "@/components/tampilan/GambarProduk";
import { useState } from "react";
import { HasilSimpan, input, judulBagian, panel, sekunder, utama } from "@/components/admin/KontrolForm";
import StatusData from "@/components/admin/StatusData";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { useSimpan } from "@/hooks/useSimpan";
import { api } from "@/lib/api";
import type { KatalogBarang } from "@/lib/types";

export default function TabKatalog() {
  const katalog = useDataAdmin<KatalogBarang[]>("/api/katalog");
  const [edit, aturEdit] = useState<KatalogBarang | "baru" | null>(null);
  const { simpan, sibuk, hasil, bersihkan } = useSimpan();
  const barang = edit === "baru" ? null : edit;
  if (!katalog.data) return <StatusData error={katalog.error} cobaLagi={katalog.muatUlang} memuat="Memuat katalog…" />;

  function buka(pilihan: typeof edit) {
    aturEdit(pilihan);
    bersihkan();
  }

  return (
    <section className={panel + " space-y-4"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={judulBagian}>Katalog barang</h2>
        <button type="button" className={utama} onClick={() => buka("baru")} disabled={sibuk}>Tambah barang</button>
      </div>
      <HasilSimpan hasil={hasil} />
      {edit && (
        <form key={barang?.id ?? "baru"} className="rounded-xl bg-halus p-4" onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const nama = String(form.get("nama")).trim();
          const kategori = String(form.get("kategori")).trim();
          const isi = barang ? { nama, kategori, aktif: form.has("aktif") }
            : { nama, kategori, satuan: String(form.get("satuan")).trim() };
          void simpan(async () => {
            const data = await api<KatalogBarang>(barang ? `/api/katalog/${encodeURIComponent(barang.id)}` : "/api/katalog", {
              method: barang ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(isi),
            });
            katalog.aturData((lama) => barang ? lama?.map((item) => item.id === data.id ? data : item) ?? [] : [...(lama ?? []), data]);
            aturEdit(null);
          }, "Katalog diperbarui.");
        }}>
          <fieldset disabled={sibuk} className="grid gap-3 text-sm font-bold sm:grid-cols-3">
            <label>Nama barang<input className={input} required name="nama" defaultValue={barang?.nama} /></label>
            <label>Kategori<input className={input} required name="kategori" defaultValue={barang?.kategori} /></label>
            {barang ? <p className="self-center">Satuan: {barang.satuan}</p> :
              <label>Satuan<input className={input} required name="satuan" /></label>}
            {barang && <label className="flex min-h-11 items-center gap-2 sm:col-span-3">
              <input type="checkbox" className="size-4 accent-aksen" name="aktif" defaultChecked={barang.aktif} />Barang aktif
            </label>}
            <div className="flex flex-wrap gap-2 sm:col-span-3">
              <button className={utama} type="submit">{sibuk ? "Menyimpan…" : "Simpan barang"}</button>
              <button className={sekunder} type="button" onClick={() => buka(null)}>Batal</button>
            </div>
          </fieldset>
        </form>
      )}
      {katalog.data.length === 0 && <p role="status" className="rounded-xl bg-halus p-4 text-sm text-redup">Belum ada barang di katalog. Tambahkan barang pertama.</p>}
      <ul className="divide-y divide-garis">
        {katalog.data.map((item) => (
          <li key={item.id} className="grid items-center gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <div className="wrap-anywhere">
              <p className="flex items-center gap-3 font-bold"><GambarProduk nama={item.nama} kategori={item.kategori} ukuran={44} className="rounded-xl" />{item.nama}</p>
              <p className="text-sm text-redup">{item.kategori} · {item.satuan}</p>
            </div>
            <span className={item.aktif ? "text-sm text-aksen" : "text-sm text-redup"}>{item.aktif ? "Aktif" : "Nonaktif"}</span>
            <button type="button" className={sekunder} disabled={sibuk} aria-label={"Ubah " + item.nama} onClick={() => buka(item)}>Ubah</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
