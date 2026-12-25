"use client";

import { useContext, useState } from "react";
import DialogProduk, { type TindakanProduk } from "@/components/admin/DialogProduk";
import StatusData from "@/components/admin/StatusData";
import LangkahAwalWarung from "@/components/admin/LangkahAwalWarung";
import { KonteksSesi } from "@/components/PembatasPeran";
import FormProduk from "@/components/produk/FormProduk";
import GambarProduk from "@/components/tampilan/GambarProduk";
import KeadaanKosong from "@/components/tampilan/KeadaanKosong";
import Muncul from "@/components/tampilan/Muncul";
import { IkonTambah } from "@/components/tampilan/Ikon";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import type { Produk, ProdukBaru, ProdukUbah } from "@/lib/types";

export default function ProdukPage() {
  const sesi = useContext(KonteksSesi);
  const { data, aturData, error, muatUlang } = useDataAdmin<Produk[]>("/api/produk");
  const [tindakan, aturTindakan] = useState<TindakanProduk | null>(null);
  const [pesan, aturPesan] = useState("");
  const [cari, aturCari] = useState("");
  const [kategori, aturKategori] = useState("");
  const [form, aturForm] = useState<"tambah" | Produk | null>(null);

  const tersaring = data?.filter((item) => (!kategori || item.kategori === kategori) &&
    item.nama.toLocaleLowerCase("id-ID").includes(cari.trim().toLocaleLowerCase("id-ID"))) ?? [];

  function bukaForm(mode: "tambah" | Produk) {
    aturPesan("");
    aturForm(mode);
  }

  async function simpan(isi: ProdukBaru | ProdukUbah, produk?: Produk) {
    const hasil = await api<Produk>(produk ? `/api/produk/${encodeURIComponent(produk.id)}` : "/api/produk", {
      method: produk ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(isi),
    });
    aturData((daftar) => produk ? daftar?.map((item) => item.id === hasil.id ? hasil : item) ?? null : [...(daftar ?? []), hasil]);
    aturForm(null);
    aturPesan(`${hasil.nama} ${produk ? "diperbarui" : "ditambahkan"}.`);
  }

  async function hapus(produk: Produk) {
    await api(`/api/produk/${encodeURIComponent(produk.id)}`, { method: "DELETE" });
    aturData((daftar) => daftar?.filter((barang) => barang.id !== produk.id) ?? null);
    aturPesan(`${produk.nama} dihapus dari daftar jual.`);
  }

  async function terima(produk: Produk, jumlah: number) {
    const hasil = await api<Produk>(`/api/produk/${encodeURIComponent(produk.id)}/terima`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jumlah }),
    });
    aturData((daftar) => daftar?.map((barang) => barang.id === hasil.id ? hasil : barang) ?? null);
    aturPesan(`Stok ${hasil.nama} diperbarui menjadi ${hasil.stok} ${hasil.satuan}.`);
  }

  async function reset() {
    await api<{ ok: true }>("/api/demo/reset", { method: "POST" });
    muatUlang();
    aturPesan("Data demo dikembalikan ke kondisi awal.");
  }

  return (
    <main className="space-y-5">
      <Muncul as="header" gaya="naik" className="flex flex-wrap items-end justify-between gap-3 border-b border-garis pb-5">
        <div>
          <h1 className="font-judul text-3xl font-extrabold tracking-tight text-tinta sm:text-4xl">Produk</h1>
          <p className="mt-1 text-sm text-redup">Kelola daftar barang warung, harga jual, dan pencatatan stok masuk.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={data === null} onClick={() => bukaForm("tambah")} className="tombol-utama">
            <IkonTambah className="size-4" />
            Tambah produk
          </button>
          {sesi?.demo && (
            <button
              type="button"
              onClick={() => { aturPesan(""); aturTindakan({ jenis: "reset" }); }}
              className="tombol-bahaya"
            >
              Reset data demo
            </button>
          )}
        </div>
      </Muncul>

      {pesan && (
        <p role="status" className="rounded-xl border border-aksen/35 bg-aksen-muda p-3.5 text-sm font-semibold text-aksen">
          {pesan}
        </p>
      )}
      {form === "tambah"
        ? <FormProduk key="tambah" mode="tambah" simpan={simpan} batal={() => aturForm(null)} />
        : form && <FormProduk key={form.id} mode="ubah" produk={form} simpan={(isi) => simpan(isi, form)} batal={() => aturForm(null)} />}

      {data && data.length > 0 && <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
        <label className="sr-only" htmlFor="cari-produk">Cari produk</label>
        <input id="cari-produk" type="search" className="kolom" placeholder="Cari produk" value={cari} onChange={(event) => aturCari(event.target.value)} />
        <label className="sr-only" htmlFor="kategori-produk">Kategori produk</label>
        <select id="kategori-produk" value={kategori} onChange={(event) => aturKategori(event.target.value)} className="kolom">
          <option value="">Semua kategori</option>
          {[...new Set(data.map((item) => item.kategori))].map((jenis) => <option key={jenis}>{jenis}</option>)}
        </select>
      </div>}
      {data === null ? (
        <StatusData error={error} cobaLagi={muatUlang} memuat="Memuat produk…" />
      ) : data.length === 0 ? (
        <LangkahAwalWarung tambah={() => bukaForm("tambah")} />
      ) : (
        <Muncul gaya="naik" className="kartu overflow-hidden">
          <table role="table" aria-label="Daftar produk" className="w-full text-left text-sm">
            <thead role="rowgroup" className="sr-only bg-halus text-redup md:not-sr-only md:table-header-group">
              <tr role="row">
                <th role="columnheader" scope="col" className="px-5 py-3 font-bold">Nama produk</th>
                <th role="columnheader" scope="col" className="px-3 py-3 font-bold">Stok</th>
                <th role="columnheader" scope="col" className="px-3 py-3 font-bold">Stok minimum</th>
                <th role="columnheader" scope="col" className="px-3 py-3 font-bold">Harga jual</th>
                <th role="columnheader" scope="col" className="px-5 py-3 text-right font-bold">Tindakan</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="block divide-y divide-garis md:table-row-group">
              {tersaring.map((produk) => (
                <tr key={produk.id} role="row" className="grid grid-cols-3 gap-2 p-4 transition-colors hover:bg-halus/55 md:table-row">
                  <th role="rowheader" scope="row" className="col-span-3 md:px-5 md:py-3.5">
                    <div className="flex items-center gap-3">
                      <GambarProduk kunci={produk.katalog_id} nama={produk.nama} kategori={produk.kategori} ukuran={52} className="rounded-xl" />
                      <div><span className="block font-bold text-tinta">{produk.nama}</span>
                        <span className="block text-xs font-medium text-redup">{produk.kategori}</span></div>
                    </div>
                  </th>
                  <td role="cell" className="md:px-3 md:py-3.5">
                    <span aria-hidden="true" className="block pb-1 text-xs font-medium text-redup md:hidden">Stok</span>
                    <span className={`inline-block rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums ${produk.stok < produk.stok_minimum ? "bg-aksen-muda text-aksen" : "bg-halus text-tinta"}`}>
                      {produk.stok} {produk.satuan}
                    </span>
                  </td>
                  <td role="cell" className="font-medium text-redup tabular-nums md:px-3 md:py-3.5">
                    <span aria-hidden="true" className="block pb-1 text-xs font-medium text-redup md:hidden">Minimum</span>
                    {produk.stok_minimum}
                  </td>
                  <td role="cell" className="font-bold text-tinta tabular-nums md:px-3 md:py-3.5">
                    <span aria-hidden="true" className="block pb-1 text-xs font-medium text-redup md:hidden">Harga jual</span>
                    {formatRupiah(produk.harga_jual)}
                  </td>
                  <td role="cell" className="col-span-3 md:px-5 md:py-3.5 md:text-right">
                    <div className="flex flex-wrap gap-2 md:justify-end">
                      <button
                        type="button"
                        aria-label={`Barang diterima untuk ${produk.nama}`}
                        onClick={() => { aturPesan(""); aturTindakan({ jenis: "terima", produk }); }}
                        className="tombol-kedua border-aksen/35 bg-aksen-muda text-xs text-aksen hover:bg-aksen/20"
                      >
                        Barang diterima
                      </button>
                      <button
                        type="button"
                        aria-label={`Ubah ${produk.nama}`}
                        onClick={() => bukaForm(produk)}
                        className="tombol-kedua text-xs"
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${produk.nama}`}
                        onClick={() => { aturPesan(""); aturTindakan({ jenis: "hapus", produk }); }}
                        className="tombol-bahaya text-xs"
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {tersaring.length === 0 && <KeadaanKosong judul="Produk tidak ditemukan">Coba kata pencarian atau kategori lain.</KeadaanKosong>}
        </Muncul>
      )}

      {tindakan && <DialogProduk tindakan={tindakan} tutup={() => aturTindakan(null)} terima={terima} reset={reset} hapus={hapus} />}
    </main>
  );
}
