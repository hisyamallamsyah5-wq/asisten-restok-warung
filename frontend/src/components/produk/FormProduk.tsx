// Form tambah dan ubah barang (FE-46). Mode tambah memilih barang dari katalog. Mode ubah tanpa kolom stok.
// Pemilik: Haykal. Lihat docs/spec-frontend.md.
import { useEffect, useRef, useState, type FormEvent } from "react";
import StatusData from "@/components/admin/StatusData";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import type { KatalogBarang, Produk, ProdukBaru, ProdukUbah } from "@/lib/types";

type Properti = { batal: () => void } & (
  | { mode: "tambah"; simpan: (isi: ProdukBaru) => Promise<void> }
  | { mode: "ubah"; produk: Produk; simpan: (isi: ProdukUbah) => Promise<void> }
);
const kontrol = "mt-1 block min-h-11 w-full rounded-lg border border-stone-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";

function PilihanKatalog({ id, pilih }: { id: string; pilih: (id: string) => void }) {
  const { data, error, muatUlang } = useDataAdmin<KatalogBarang[]>("/api/katalog");
  const [cari, aturCari] = useState("");
  if (!data) return <StatusData error={error} cobaLagi={muatUlang} memuat="Memuat katalog…" />;
  const cocok = data.filter((item) => item.aktif && (
    item.id === id || item.nama.toLocaleLowerCase("id-ID").includes(cari.trim().toLocaleLowerCase("id-ID"))
  ));
  return (
    <div className="space-y-2">
      <label className="block">Cari katalog<input type="search" value={cari} onChange={(e) => aturCari(e.target.value)} className={kontrol} /></label>
      <label className="block">Barang katalog
        <select value={id} onChange={(e) => pilih(e.target.value)} className={kontrol}>
          <option value="">{cocok.length ? "Pilih barang" : "Barang tidak ditemukan"}</option>
          {cocok.map((item) => <option key={item.id} value={item.id}>{item.nama} · {item.satuan}</option>)}
        </select>
      </label>
    </div>
  );
}

export default function FormProduk(properti: Properti) {
  const [katalogId, aturKatalogId] = useState("");
  const [pesan, aturPesan] = useState("");
  const [memproses, aturMemproses] = useState(false);
  const terkunci = useRef(false);
  const panel = useRef<HTMLElement>(null);
  const produk = properti.mode === "ubah" ? properti.produk : null;

  useEffect(() => { panel.current?.focus(); }, []);

  async function kirim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (terkunci.current) return;
    if (properti.mode === "tambah" && !katalogId) {
      aturPesan("Pilih barang dari katalog.");
      return;
    }
    const data = new FormData(event.currentTarget);
    function angka(nama: string) {
      const nilai = data.get(nama);
      return typeof nilai === "string" && nilai.trim() ? Number(nilai) : NaN;
    }
    const isi = { harga_jual: angka("harga_jual"), harga_beli_terakhir: angka("harga_beli_terakhir"), stok_minimum: angka("stok_minimum") };
    const stok = properti.mode === "tambah" ? angka("stok") : 0;
    if ([...Object.values(isi), stok].some((nilai) => !Number.isSafeInteger(nilai) || nilai < 0)) {
      aturPesan("Harga dan stok harus berupa bilangan bulat minimal 0.");
      return;
    }
    terkunci.current = true;
    aturMemproses(true);
    aturPesan("");
    try {
      if (properti.mode === "tambah") await properti.simpan({ ...isi, katalog_id: katalogId, stok });
      else await properti.simpan(isi);
    } catch (gagal) {
      aturPesan(gagal instanceof Error ? gagal.message : "Gagal menyimpan produk");
    } finally {
      aturMemproses(false);
      terkunci.current = false;
    }
  }

  return (
    <section ref={panel} tabIndex={-1} aria-labelledby="judul-form-produk" className="rounded-2xl border border-blue-200 bg-white p-4 shadow-sm focus-visible:outline-2 focus-visible:outline-blue-700 sm:p-5">
      <h2 id="judul-form-produk" className="mb-4 font-judul text-xl font-bold text-blue-950">{produk ? `Ubah ${produk.nama}` : "Tambah produk dari katalog"}</h2>
      <form onSubmit={kirim} noValidate aria-busy={memproses}>
        <fieldset disabled={memproses} className="space-y-3 text-sm font-semibold">
          {properti.mode === "tambah" && <PilihanKatalog id={katalogId} pilih={aturKatalogId} />}
          <div className="grid gap-3 sm:grid-cols-2">
            <label>Harga jual<input name="harga_jual" type="number" min={0} step={1} inputMode="numeric" defaultValue={produk?.harga_jual ?? 0} className={kontrol} /></label>
            <label>Harga beli terakhir<input name="harga_beli_terakhir" type="number" min={0} step={1} inputMode="numeric" defaultValue={produk?.harga_beli_terakhir ?? 0} className={kontrol} /></label>
            {properti.mode === "tambah" && <label>Stok awal<input name="stok" type="number" min={0} step={1} inputMode="numeric" defaultValue={0} className={kontrol} /></label>}
            <label>Stok minimum<input name="stok_minimum" type="number" min={0} step={1} inputMode="numeric" defaultValue={produk?.stok_minimum ?? 0} className={kontrol} /></label>
          </div>
          {pesan && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-900">{pesan}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={properti.batal} className="min-h-11 cursor-pointer rounded-lg border border-stone-300 px-4 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-blue-700">Batal</button>
            <button type="submit" className="min-h-11 cursor-pointer rounded-lg bg-blue-900 px-4 font-bold text-white hover:bg-blue-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-70">{memproses ? "Menyimpan…" : "Simpan produk"}</button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}
