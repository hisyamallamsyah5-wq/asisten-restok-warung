import GambarProduk from "@/components/tampilan/GambarProduk";
import Muncul from "@/components/tampilan/Muncul";
import { formatRupiah } from "@/lib/format";
import type { Keranjang } from "@/lib/keranjang";
import type { Produk } from "@/lib/types";

type PropertiGrid = {
  produk: Produk[];
  items: Keranjang["items"];
  tambah: (produk: Produk, asal?: DOMRect) => void;
};

export default function GridProduk({ produk, items, tambah }: PropertiGrid) {
  return (
    <Muncul as="ul" daftar className="grid gap-3 min-[360px]:grid-cols-2 lg:grid-cols-3">
      {produk.map((barang, urutan) => {
        const diKeranjang = items.find((item) => item.produk.id === barang.id)?.jumlah ?? 0;
        const menipis = barang.stok <= barang.stok_minimum;
        const kelasKartu = `kartu flex min-w-0 flex-col overflow-hidden p-3 transition-transform duration-150 hover:-translate-y-0.5 sm:p-4 ${diKeranjang > 0 ? "border-aksen/60" : ""}`;
        const isiKartu = (
          <>
            <div className="mb-3 overflow-hidden rounded-xl">
              <GambarProduk
                kunci={barang.katalog_id}
                nama={barang.nama}
                kategori={barang.kategori}
                ukuran={240}
                className="aspect-square w-full rounded-xl"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-halus px-2 py-0.5 text-[11px] font-semibold text-redup">
                {barang.kategori}
              </span>
              {diKeranjang > 0 && (
                <span key={diKeranjang} className="letup rounded-full bg-aksen px-2 py-0.5 text-xs font-extrabold text-di-aksen tabular-nums">
                  {diKeranjang}
                </span>
              )}
            </div>
            <h3 className="mt-2.5 font-judul text-base leading-snug font-bold break-words text-tinta">{barang.nama}</h3>
            <p className="mt-1 font-judul text-lg leading-tight font-extrabold text-tinta tabular-nums">
              {formatRupiah(barang.harga_jual)}
            </p>
            <p className={`my-2.5 text-xs font-semibold ${barang.stok === 0 ? "text-bahaya" : menipis ? "text-aksen" : "text-redup"}`}>
              {barang.stok === 0 ? "Stok habis" : `Stok ${barang.stok} ${barang.satuan}`}
            </p>
            <button
              type="button"
              aria-label={`Tambah ${barang.nama} ke keranjang`}
              disabled={barang.stok === 0}
              onClick={(event) => tambah(barang, event.currentTarget.closest("li")?.getBoundingClientRect())}
              className={`mt-auto min-h-11 cursor-pointer rounded-xl px-3 py-1.5 text-sm font-bold transition-colors active:scale-97 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen disabled:cursor-default disabled:border-garis disabled:bg-halus disabled:text-zinc-500 ${diKeranjang > 0 ? "bg-aksen text-di-aksen hover:bg-yellow-300" : "border border-garis bg-halus text-tinta hover:border-aksen/50 hover:bg-aksen-muda hover:text-aksen"}`}
            >
              {barang.stok === 0 ? "Habis" : diKeranjang > 0 ? `Tambah (${diKeranjang})` : "+ Tambah"}
            </button>
          </>
        );
        if (urutan >= 8) {
          return (
            <li key={barang.id} className={kelasKartu}>
              {isiKartu}
            </li>
          );
        }
        return (
          <Muncul
            as="li"
            anak
            tunda={urutan * 0.03}
            gaya="skala"
            key={barang.id}
            className={kelasKartu}
          >
            {isiKartu}
          </Muncul>
        );
      })}
    </Muncul>
  );
}
