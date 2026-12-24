import Link from "next/link";

export default function LangkahAwalWarung({ tambah }: { tambah?: () => void }) {
  const gaya = "tautan-garis text-tinta hover:text-aksen";
  const langkah = [
    {
      nomor: "01",
      isi: tambah
        ? <button type="button" onClick={tambah} className={gaya}>Pilih barang dari katalog</button>
        : <Link href="/admin/produk" className={gaya}>Pilih barang dari katalog</Link>,
    },
    { nomor: "02", isi: <Link href="/kasir" className={gaya}>Catat penjualan pertama di kasir</Link> },
    { nomor: "03", isi: <Link href="/admin/asisten" className={gaya}>Minta Asisten menyiapkan belanja stok</Link> },
  ];

  return (
    <section className="kartu border-aksen/30 bg-aksen-muda/40 p-5 text-tinta">
      <h2 className="font-judul text-lg font-extrabold text-tinta">Mulai jualan</h2>
      <ol className="mt-3 grid gap-2 sm:grid-cols-3">
        {langkah.map(({ nomor, isi }) => (
          <li key={nomor} className="flex items-center gap-3 rounded-xl border border-garis bg-permukaan px-3.5 py-2 text-sm">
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
