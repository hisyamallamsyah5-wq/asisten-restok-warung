import AngkaBergerak from "@/components/tampilan/AngkaBergerak";
import GambarProduk from "@/components/tampilan/GambarProduk";
import { IkonKeranjang } from "@/components/tampilan/Ikon";
import { formatRupiah } from "@/lib/format";
import type { AksiKeranjang, Keranjang as IsiKeranjang } from "@/lib/keranjang";

type PropertiKeranjang = {
  keranjang: IsiKeranjang;
  ubah: (aksi: AksiKeranjang) => void;
  bayar: () => void;
};

const gayaKontrol = "inline-grid size-11 cursor-pointer place-items-center rounded-xl border border-garis bg-latar font-bold text-tinta transition-colors hover:bg-halus active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen";

export default function Keranjang({ keranjang, ubah, bayar }: PropertiKeranjang) {
  const jumlah = keranjang.items.reduce((total, item) => total + item.jumlah, 0);

  return (
    <section id="keranjang" aria-labelledby="judul-keranjang" className="kartu scroll-mt-20 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-x-3 border-b border-garis bg-halus px-5 py-4 text-tinta">
        <div className="flex items-center gap-2">
          <IkonKeranjang className="size-4.5 text-aksen" />
          <h2 id="judul-keranjang" className="font-judul text-lg font-extrabold">Keranjang</h2>
        </div>
        <p key={jumlah} aria-live="polite" className="letup rounded-full bg-aksen px-2.5 py-0.5 text-xs font-extrabold text-di-aksen tabular-nums">
          {jumlah} barang
        </p>
      </div>

      <div className="space-y-4 px-5 pt-4 pb-5">
        {keranjang.items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-garis bg-latar p-4 text-sm text-redup">
            Keranjang kosong. Tambahkan barang dari daftar.
          </p>
        ) : (
          <>
            <ul className="max-h-[42vh] divide-y divide-garis overflow-y-auto">
              {keranjang.items.map(({ produk, jumlah: kuantitas }) => (
                <li key={produk.id} className="space-y-2 p-1 pb-3 not-first:pt-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <p className="flex items-center gap-2 font-bold text-tinta"><GambarProduk kunci={produk.katalog_id} nama={produk.nama} kategori={produk.kategori} ukuran={36} className="rounded-lg" />{produk.nama}</p>
                    <p className="text-sm font-bold text-tinta tabular-nums">{formatRupiah(produk.harga_jual * kuantitas)}</p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button type="button" className={gayaKontrol} aria-label={`Kurangi ${produk.nama}`} onClick={() => ubah({ jenis: "kurang", produkId: produk.id })}>−</button>
                      <span className="min-w-6 text-center text-sm font-bold tabular-nums">{kuantitas}</span>
                      <button type="button" className={gayaKontrol} aria-label={`Tambah jumlah ${produk.nama}`} onClick={() => ubah({ jenis: "tambah", produk })}>+</button>
                    </div>
                    <button
                      type="button"
                      aria-label={`Hapus ${produk.nama}`}
                      className="min-h-11 min-w-11 cursor-pointer rounded-xl px-2.5 text-sm font-semibold text-bahaya hover:bg-bahaya-latar focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bahaya"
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
              className="tautan-garis text-xs text-redup hover:text-tinta"
            >
              Kosongkan keranjang
            </button>
          </>
        )}

        {keranjang.peringatan && (
          <p role="alert" className="rounded-xl border border-aksen/35 bg-aksen-muda p-3 text-sm font-semibold text-aksen">
            {keranjang.peringatan}
          </p>
        )}

        <div className="flex items-baseline justify-between gap-2 border-t border-garis pt-4">
          <span className="text-sm font-semibold text-redup">Total</span>
          <strong className="font-judul text-2xl font-extrabold text-aksen tabular-nums"><AngkaBergerak nilai={keranjang.total} format={formatRupiah} /></strong>
        </div>
        <button
          type="button"
          onClick={bayar}
          disabled={keranjang.items.length === 0}
          className="tombol-utama min-h-12 w-full"
        >
          Bayar
        </button>
      </div>
    </section>
  );
}
