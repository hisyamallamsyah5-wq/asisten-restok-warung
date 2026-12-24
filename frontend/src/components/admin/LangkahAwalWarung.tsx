import Link from "next/link";

export default function LangkahAwalWarung({ tambah }: { tambah?: () => void }) {
  const gaya = "inline-flex min-h-11 cursor-pointer items-center rounded-lg px-2 font-semibold text-blue-900 underline underline-offset-4 hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-blue-700";
  return (
    <section className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-blue-950 sm:p-5">
      <h2 className="font-judul text-xl font-bold">Mulai jualan</h2>
      <ol className="ml-5 mt-2 list-decimal space-y-1 text-sm">
        <li>{tambah ? <button type="button" onClick={tambah} className={gaya}>Pilih barang dari katalog</button> : <Link href="/admin/produk" className={gaya}>Pilih barang dari katalog</Link>}</li>
        <li><Link href="/kasir" className={gaya}>Catat penjualan pertama di kasir</Link></li>
        <li><Link href="/admin/asisten" className={gaya}>Minta Asisten menyiapkan belanja stok</Link></li>
      </ol>
    </section>
  );
}
