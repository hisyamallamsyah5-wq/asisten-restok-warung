import { formatRupiah } from "@/lib/format";
import type { Keranjang } from "@/lib/keranjang";
import type { Produk } from "@/lib/types";

type PropertiGrid = {
  produk: Produk[];
  items: Keranjang["items"];
  tambah: (produk: Produk) => void;
};

export default function GridProduk({ produk, items, tambah }: PropertiGrid) {
  return (
    <ul className="grid gap-3 min-[360px]:grid-cols-2 lg:grid-cols-3">
      {produk.map((barang) => {
        const diKeranjang = items.find((item) => item.produk.id === barang.id)?.jumlah ?? 0;
        return (
          <li key={barang.id} className="flex min-w-0 flex-col rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
            <span className="self-start rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-900">
              {barang.kategori}
            </span>
            <h3 className="mt-3 font-semibold break-words text-slate-950">{barang.nama}</h3>
            <p className="mt-1 text-lg leading-tight font-bold text-blue-950 tabular-nums">
              {formatRupiah(barang.harga_jual)}
            </p>
            <p className={`my-3 text-xs ${barang.stok <= barang.stok_minimum ? "font-semibold text-amber-900" : "text-slate-600"}`}>
              {barang.stok === 0 ? "Stok habis" : `Stok ${barang.stok} ${barang.satuan}`}
            </p>
            <button
              type="button"
              aria-label={`Tambah ${barang.nama} ke keranjang`}
              disabled={barang.stok === 0}
              onClick={() => tambah(barang)}
              className="mt-auto min-h-11 cursor-pointer rounded-xl border border-blue-200 bg-blue-50 px-2 py-1.5 text-sm font-bold text-blue-900 transition-colors hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-default disabled:border-stone-200 disabled:bg-stone-100 disabled:text-slate-500 motion-reduce:transition-none"
            >
              {barang.stok === 0 ? "Habis" : diKeranjang > 0 ? `Tambah (${diKeranjang})` : "+ Tambah"}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
