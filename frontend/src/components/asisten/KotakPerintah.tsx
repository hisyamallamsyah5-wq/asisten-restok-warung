import type { FormEvent } from "react";
import { perintahBelanja, perintahHarga, perintahStok } from "@/lib/asisten";

type Properti = {
  pesan: string;
  aturPesan: (pesan: string) => void;
  kirim: (pesan: string, lanjutan: boolean) => void;
  sibuk: boolean;
  bisaLanjut: boolean;
};

const tombol = "min-h-11 cursor-pointer rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-default disabled:opacity-60";

export default function KotakPerintah({ pesan, aturPesan, kirim, sibuk, bisaLanjut }: Properti) {
  function jalankan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    kirim(pesan, false);
  }

  return (
    <form onSubmit={jalankan} className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 text-blue-950 shadow-sm sm:p-5">
      <label htmlFor="perintah-asisten" className="block font-judul text-lg font-bold">Perintah untuk Asisten</label>
      <textarea
        id="perintah-asisten"
        value={pesan}
        onChange={(event) => aturPesan(event.target.value)}
        placeholder={perintahBelanja}
        rows={2}
        className="block min-h-20 w-full resize-y rounded-xl border border-stone-200 bg-krem px-4 py-3 text-base text-slate-950 placeholder:text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={sibuk} onClick={() => kirim(perintahStok, false)} className={`${tombol} border border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100`}>
            {perintahStok}
          </button>
          {process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && (
            <>
              <button type="button" onClick={() => aturPesan(perintahBelanja)} className={`${tombol} text-blue-900 underline underline-offset-4 hover:bg-blue-50`}>Contoh belanja stok</button>
              <button type="button" onClick={() => aturPesan(perintahHarga)} className={`${tombol} text-blue-900 underline underline-offset-4 hover:bg-blue-50`}>Contoh ubah harga</button>
            </>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {bisaLanjut && (
            <button type="button" onClick={() => kirim(pesan, true)} disabled={sibuk || !pesan.trim()} className={`${tombol} border border-blue-200 text-blue-900 hover:bg-blue-50`}>
              Lanjut bertanya
            </button>
          )}
          <button type="submit" disabled={sibuk || !pesan.trim()} className={`${tombol} bg-blue-900 px-4 font-bold text-white hover:bg-blue-950`}>
            Jalankan
          </button>
        </div>
      </div>
    </form>
  );
}
