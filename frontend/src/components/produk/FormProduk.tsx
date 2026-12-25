// Form tambah dan ubah barang (FE-46). Mode tambah memilih barang dari katalog. Mode ubah tanpa kolom stok.
// Pemilik dapat menambahkan foto produk sendiri yang tersimpan lokal di browser.
import { useContext, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import StatusData from "@/components/admin/StatusData";
import { KonteksSesi } from "@/components/PembatasPeran";
import { IkonFoto } from "@/components/tampilan/Ikon";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { bacaFotoUntukBarang, hapusFotoProduk, siapkanFotoUnggahan, simpanFotoProduk } from "@/lib/gambar";
import type { KatalogBarang, Produk, ProdukBaru, ProdukUbah } from "@/lib/types";

type Properti = { batal: () => void } & (
  | { mode: "tambah"; simpan: (isi: ProdukBaru) => Promise<void> }
  | { mode: "ubah"; produk: Produk; simpan: (isi: ProdukUbah) => Promise<void> }
);

function PilihanKatalog({
  id,
  pilih,
}: {
  id: string;
  pilih: (id: string, nama: string) => void;
}) {
  const { data, error, muatUlang } = useDataAdmin<KatalogBarang[]>("/api/katalog");
  const [cari, aturCari] = useState("");
  if (!data) return <StatusData error={error} cobaLagi={muatUlang} memuat="Memuat katalog…" />;
  const cocok = data.filter((item) => item.aktif && (
    item.id === id || item.nama.toLocaleLowerCase("id-ID").includes(cari.trim().toLocaleLowerCase("id-ID"))
  ));
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block">Cari katalog<input type="search" value={cari} onChange={(e) => aturCari(e.target.value)} className="kolom mt-1.5" /></label>
      <label className="block">Barang katalog
        <select
          value={id}
          onChange={(e) => {
            const terpilih = data.find((item) => item.id === e.target.value);
            pilih(e.target.value, terpilih?.nama ?? "");
          }}
          className="kolom mt-1.5"
        >
          <option value="">{cocok.length ? "Pilih barang" : "Barang tidak ditemukan"}</option>
          {cocok.map((item) => <option key={item.id} value={item.id}>{item.nama} · {item.satuan}</option>)}
        </select>
      </label>
    </div>
  );
}

export default function FormProduk(properti: Properti) {
  const sesi = useContext(KonteksSesi);
  const warungId = sesi?.warung_id ?? null;
  const produk = properti.mode === "ubah" ? properti.produk : null;

  const [katalogId, aturKatalogId] = useState("");
  const [namaKatalog, aturNamaKatalog] = useState("");
  const [pratinjauFoto, aturPratinjauFoto] = useState<string | null>(() =>
    produk ? bacaFotoUntukBarang(produk.katalog_id, produk.nama, warungId) : null,
  );
  const [fotoDiubah, aturFotoDiubah] = useState(false);
  const [pesan, aturPesan] = useState("");
  const [memproses, aturMemproses] = useState(false);
  const terkunci = useRef(false);
  const panel = useRef<HTMLElement>(null);
  const inputFoto = useRef<HTMLInputElement>(null);

  useEffect(() => { panel.current?.focus(); }, []);

  async function pilihFoto(event: ChangeEvent<HTMLInputElement>) {
    const berkas = event.target.files?.[0];
    if (!berkas) return;
    aturPesan("");
    try {
      const dataUrl = await siapkanFotoUnggahan(berkas);
      aturPratinjauFoto(dataUrl);
      aturFotoDiubah(true);
    } catch (gagal) {
      aturPesan(gagal instanceof Error ? gagal.message : "Gagal memproses foto produk.");
    }
  }

  function hapusFoto() {
    aturPratinjauFoto(null);
    aturFotoDiubah(true);
    if (inputFoto.current) inputFoto.current.value = "";
  }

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
    const rawHargaJual = data.get("harga_jual");
    if (typeof rawHargaJual !== "string" || !rawHargaJual.trim()) {
      aturPesan("Harga jual wajib diisi dan harus lebih dari Rp0.");
      return;
    }
    const isi = { harga_jual: angka("harga_jual"), harga_beli_terakhir: angka("harga_beli_terakhir"), stok_minimum: angka("stok_minimum") };
    const stok = properti.mode === "tambah" ? angka("stok") : 0;
    if ([...Object.values(isi), stok].some((nilai) => !Number.isSafeInteger(nilai) || nilai < 0)) {
      aturPesan("Harga dan stok harus berupa bilangan bulat minimal 0.");
      return;
    }
    if (isi.harga_jual <= 0) {
      aturPesan("Harga jual harus lebih dari Rp0.");
      return;
    }
    terkunci.current = true;
    aturMemproses(true);
    aturPesan("");
    try {
      if (properti.mode === "tambah") await properti.simpan({ ...isi, katalog_id: katalogId, stok });
      else await properti.simpan(isi);

      if (fotoDiubah) {
        const kunciSimpan = produk ? produk.katalog_id : katalogId;
        const namaSimpan = produk ? produk.nama : namaKatalog;
        if (pratinjauFoto) {
          if (kunciSimpan) simpanFotoProduk(kunciSimpan, pratinjauFoto, warungId);
          if (namaSimpan) simpanFotoProduk(namaSimpan, pratinjauFoto, warungId);
        } else {
          if (kunciSimpan) hapusFotoProduk(kunciSimpan, warungId);
          if (namaSimpan) hapusFotoProduk(namaSimpan, warungId);
        }
      }
    } catch (gagal) {
      aturPesan(gagal instanceof Error ? gagal.message : "Gagal menyimpan produk");
    } finally {
      aturMemproses(false);
      terkunci.current = false;
    }
  }

  return (
    <section ref={panel} tabIndex={-1} aria-labelledby="judul-form-produk" className="kartu border-aksen/40 p-5 focus-visible:outline-2 focus-visible:outline-aksen sm:p-6">
      <h2 id="judul-form-produk" className="mb-4 font-judul text-xl font-extrabold text-tinta">
        {produk ? `Ubah ${produk.nama}` : "Tambah produk dari katalog"}
      </h2>
      <form onSubmit={kirim} noValidate aria-busy={memproses}>
        <fieldset disabled={memproses} className="space-y-4 text-sm font-bold text-tinta">
          {properti.mode === "tambah" && (
            <PilihanKatalog
              id={katalogId}
              pilih={(id, nama) => {
                aturKatalogId(id);
                aturNamaKatalog(nama);
              }}
            />
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <label>Harga jual<input name="harga_jual" type="number" min={1} step={1} inputMode="numeric" placeholder="Contoh: 18000" defaultValue={produk ? produk.harga_jual : ""} className="kolom mt-1.5 tabular-nums" /></label>
            <label>Harga beli terakhir<input name="harga_beli_terakhir" type="number" min={0} step={1} inputMode="numeric" defaultValue={produk?.harga_beli_terakhir ?? 0} className="kolom mt-1.5 tabular-nums" /></label>
            {properti.mode === "tambah" && <label>Stok awal<input name="stok" type="number" min={0} step={1} inputMode="numeric" defaultValue={0} className="kolom mt-1.5 tabular-nums" /></label>}
            <label>Stok minimum<input name="stok_minimum" type="number" min={0} step={1} inputMode="numeric" defaultValue={produk?.stok_minimum ?? 0} className="kolom mt-1.5 tabular-nums" /></label>
          </div>

          <div className="rounded-xl border border-garis bg-latar p-4">
            <div className="flex flex-wrap items-center gap-4">
              {pratinjauFoto ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={pratinjauFoto} alt="Pratinjau foto produk" className="size-16 shrink-0 rounded-xl border border-garis object-cover" />
              ) : (
                <div aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-xl border border-dashed border-garis bg-permukaan text-redup">
                  <IkonFoto className="size-6" />
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-2">
                <label htmlFor="foto-produk" className="block text-sm font-bold text-tinta">
                  Foto produk (opsional)
                </label>
                <p className="text-xs font-normal text-redup">
                  Unggah foto asli barang dari galeri atau kamera (JPG, PNG, WebP, maks. 5 MB). Tersimpan di perangkat ini.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={inputFoto}
                    id="foto-produk"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/avif"
                    onChange={pilihFoto}
                    className="block w-full max-w-xs cursor-pointer text-xs font-medium text-redup file:mr-3 file:min-h-10 file:cursor-pointer file:rounded-lg file:border file:border-garis file:bg-halus file:px-3 file:text-xs file:font-bold file:text-tinta hover:file:bg-zinc-800"
                  />
                  {pratinjauFoto && (
                    <button type="button" onClick={hapusFoto} className="tombol-bahaya min-h-10 px-3 text-xs">
                      Hapus foto
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {pesan && <p role="alert" className="rounded-xl border border-rose-900/70 bg-bahaya-latar p-3 text-bahaya">{pesan}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={properti.batal} className="tombol-kedua">Batal</button>
            <button type="submit" className="tombol-utama">{memproses ? "Menyimpan…" : "Simpan produk"}</button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}
