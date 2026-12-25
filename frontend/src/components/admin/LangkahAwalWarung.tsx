import Link from "next/link";

export default function LangkahAwalWarung({ tambah }: { tambah?: () => void }) {
  const gaya = "tautan-garis text-tinta hover:text-aksen";
  const langkah = [
    {
      nomor: "1",
      isi: tambah
        ? <button type="button" onClick={tambah} className={gaya}>Pilih barang dari katalog</button>
        : <Link href="/admin/produk" className={gaya}>Pilih barang dari katalog</Link>,
    },
    { nomor: "2", isi: <Link href="/kasir" className={gaya}>Catat penjualan pertama di kasir</Link> },
    { nomor: "3", isi: <Link href="/admin/asisten" className={gaya}>Minta Asisten menyiapkan belanja stok</Link> },
  ];

  return (
    <section className="kartu border-aksen/35 bg-aksen-muda/35 p-5 text-tinta sm:p-6">
      <h2 className="font-judul text-xl font-extrabold text-tinta">Mulai jualan</h2>
      <p className="mt-1 text-sm text-redup">Tiga langkah cepat untuk mulai mencatat stok dan penjualan warung.</p>
      <ol className="mt-4 grid gap-2.5 sm:grid-cols-3">
        {langkah.map(({ nomor, isi }) => (
          <li key={nomor} className="flex items-center gap-3 rounded-xl border border-garis bg-permukaan px-3.5 py-2.5 text-sm">
            <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-lg bg-aksen font-judul text-xs font-extrabold text-di-aksen">
              {nomor}
            </span>
            <div className="min-w-0">{isi}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}
