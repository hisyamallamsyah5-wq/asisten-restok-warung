import { formatRupiah } from "@/lib/format";
import type { AksiKeranjang, Keranjang as IsiKeranjang } from "@/lib/keranjang";

type PropertiKeranjang = {
  keranjang: IsiKeranjang;
  ubah: (aksi: AksiKeranjang) => void;
  bayar: () => void;
};

const gayaKontrol = "inline-grid size-11 cursor-pointer place-items-center rounded-lg border border-stone-200 font-bold text-blue-950 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";

export default function Keranjang({ keranjang, ubah, bayar }: PropertiKeranjang) {
  const jumlah = keranjang.items.reduce((total, item) => total + item.jumlah, 0);

  return (
    <section id="keranjang" aria-labelledby="judul-keranjang" className="scroll-mt-4 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm md:sticky md:top-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 bg-blue-950 px-4 py-3 text-white sm:px-5">
        <h2 id="judul-keranjang" className="font-judul text-lg font-bold">Keranjang</h2>
        <p aria-live="polite" className="rounded-full bg-white/15 px-2.5 py-1 text-sm tabular-nums">{jumlah} barang</p>
      </div>

      <div className="space-y-4 px-4 pt-4 pb-5 sm:px-5">
        {keranjang.items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-blue-200 bg-blue-50 p-4 text-sm text-slate-700">
            Keranjang kosong. Tambahkan barang dari daftar.
          </p>
        ) : (
          <>
            <ul className="max-h-[42vh] divide-y divide-stone-200 overflow-y-auto">
              {keranjang.items.map(({ produk, jumlah: kuantitas }) => (
                <li key={produk.id} className="space-y-2 p-1 pb-3 not-first:pt-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <p className="font-semibold text-slate-950">{produk.nama}</p>
                    <p className="text-sm font-bold text-slate-950 tabular-nums">{formatRupiah(produk.harga_jual * kuantitas)}</p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button type="button" className={gayaKontrol} aria-label={`Kurangi ${produk.nama}`} onClick={() => ubah({ jenis: "kurang", produkId: produk.id })}>−</button>
                      <span className="min-w-5 text-center text-sm font-bold tabular-nums">{kuantitas}</span>
                      <button type="button" className={gayaKontrol} aria-label={`Tambah jumlah ${produk.nama}`} onClick={() => ubah({ jenis: "tambah", produk })}>+</button>
                    </div>
                    <button
                      type="button"
                      aria-label={`Hapus ${produk.nama}`}
                      className="min-h-11 min-w-11 cursor-pointer rounded-lg px-2 text-sm font-semibold text-red-800 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                      onClick={() => ubah({ jenis: "hapus", produkId: produk.id })}
                    >
                      Hapus
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => ubah({ jenis: "kosongkan" })}
              className="min-h-11 cursor-pointer rounded-lg px-2 text-sm font-semibold text-slate-700 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Kosongkan keranjang
            </button>
          </>
        )}

        {keranjang.peringatan && <p role="alert" className="rounded-lg bg-amber-100 p-3 text-sm font-semibold text-amber-950">{keranjang.peringatan}</p>}
        <div className="flex items-baseline justify-between gap-2 border-t border-stone-200 pt-4">
          <span className="text-sm font-semibold text-slate-700">Total</span>
          <strong className="text-xl font-bold text-blue-950 tabular-nums">{formatRupiah(keranjang.total)}</strong>
        </div>
        <button
          type="button"
          onClick={bayar}
          disabled={keranjang.items.length === 0}
          className="min-h-12 w-full cursor-pointer rounded-xl bg-blue-900 px-4 py-2 font-bold text-white transition-colors hover:bg-blue-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-default disabled:bg-blue-100 disabled:text-blue-900 motion-reduce:transition-none"
        >
          Bayar
        </button>
      </div>
    </section>
  );
}
