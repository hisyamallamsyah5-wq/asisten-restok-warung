"use client";

import { useState } from "react";
import DialogProduk, { type TindakanProduk } from "@/components/admin/DialogProduk";
import StatusData from "@/components/admin/StatusData";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import type { Produk } from "@/lib/types";

export default function ProdukPage() {
  const { data, aturData, error, muatUlang } = useDataAdmin<Produk[]>("/api/produk");
  const [tindakan, aturTindakan] = useState<TindakanProduk | null>(null);
  const [pesan, aturPesan] = useState("");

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
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-judul text-3xl font-bold tracking-tight text-blue-950 sm:text-4xl">Produk</h1>
        <button
          type="button"
          onClick={() => { aturPesan(""); aturTindakan({ jenis: "reset" }); }}
          className="min-h-11 cursor-pointer rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
        >
          Reset data demo
        </button>
      </header>

      {pesan && <p role="status" className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm font-semibold text-blue-950">{pesan}</p>}
      {data === null ? <StatusData error={error} cobaLagi={muatUlang} memuat="Memuat produk…" /> : data.length === 0 ? (
        <p role="status" className="rounded-2xl border border-stone-200 bg-white p-4 text-sm text-slate-700">Belum ada produk.</p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <table role="table" aria-label="Daftar produk" className="w-full text-left text-sm">
            <thead role="rowgroup" className="sr-only bg-blue-950 text-white md:not-sr-only md:table-header-group">
              <tr role="row">
                <th role="columnheader" scope="col" className="px-4 py-3">Nama produk</th>
                <th role="columnheader" scope="col" className="px-3 py-3">Stok</th>
                <th role="columnheader" scope="col" className="px-3 py-3">Stok minimum</th>
                <th role="columnheader" scope="col" className="px-3 py-3">Harga jual</th>
                <th role="columnheader" scope="col" className="px-4 py-3 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="block divide-y divide-stone-200 md:table-row-group">
              {data.map((produk) => (
                <tr key={produk.id} role="row" className="grid grid-cols-3 gap-2 p-4 md:table-row">
                  <th role="rowheader" scope="row" className="col-span-3 md:px-4 md:py-3">
                    <span className="block font-semibold text-slate-950">{produk.nama}</span>
                    <span className="block text-xs font-normal text-slate-600">{produk.kategori}</span>
                  </th>
                  <td role="cell" className="md:px-3 md:py-3">
                    <span aria-hidden="true" className="block pb-1 text-xs text-slate-600 md:hidden">Stok</span>
                    <span className={`inline-block rounded-md px-1.5 py-0.5 font-semibold tabular-nums ${produk.stok < produk.stok_minimum ? "bg-amber-100 text-amber-950" : "bg-blue-50 text-blue-950"}`}>
                      {produk.stok} {produk.satuan}
                    </span>
                  </td>
                  <td role="cell" className="tabular-nums md:px-3 md:py-3">
                    <span aria-hidden="true" className="block pb-1 text-xs text-slate-600 md:hidden">Minimum</span>
                    {produk.stok_minimum}
                  </td>
                  <td role="cell" className="font-semibold tabular-nums md:px-3 md:py-3">
                    <span aria-hidden="true" className="block pb-1 text-xs font-normal text-slate-600 md:hidden">Harga jual</span>
                    {formatRupiah(produk.harga_jual)}
                  </td>
                  <td role="cell" className="col-span-3 md:px-4 md:py-3 md:text-right">
                    <button
                      type="button"
                      aria-label={`Barang diterima untuk ${produk.nama}`}
                      onClick={() => { aturPesan(""); aturTindakan({ jenis: "terima", produk }); }}
                      className="min-h-11 w-full cursor-pointer rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-900 hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 md:w-auto"
                    >
                      Barang diterima
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tindakan && <DialogProduk tindakan={tindakan} tutup={() => aturTindakan(null)} terima={terima} reset={reset} />}
    </main>
  );
}
