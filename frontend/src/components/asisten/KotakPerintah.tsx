import type { FormEvent } from "react";
import { perintahBelanja, perintahHarga, perintahStok } from "@/lib/asisten";

type Properti = {
  pesan: string;
  aturPesan: (pesan: string) => void;
  kirim: (pesan: string, lanjutan: boolean) => void;
  sibuk: boolean;
  bisaLanjut: boolean;
};

export default function KotakPerintah({ pesan, aturPesan, kirim, sibuk, bisaLanjut }: Properti) {
  function jalankan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    kirim(pesan, false);
  }

  return (
    <form onSubmit={jalankan} className="space-y-3 rounded-2xl bg-blue-950 p-4 text-white shadow-sm sm:p-6">
      <label htmlFor="perintah-asisten" className="block font-judul text-lg font-bold">Perintah untuk Asisten</label>
      <textarea
        id="perintah-asisten"
        value={pesan}
        onChange={(event) => aturPesan(event.target.value)}
        placeholder={perintahBelanja}
        rows={2}
        className="block min-h-20 w-full resize-y rounded-xl bg-white px-4 py-3 text-base text-slate-950 placeholder:text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={sibuk} onClick={() => kirim(perintahStok, false)} className="min-h-11 cursor-pointer rounded-lg border border-blue-300/70 px-3 text-sm font-semibold text-blue-100 hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-default disabled:opacity-75">
            {perintahStok}
          </button>
          {process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && (
            <>
              <button type="button" onClick={() => aturPesan(perintahBelanja)} className="min-h-11 cursor-pointer rounded-lg px-2 text-sm font-semibold text-blue-100 underline underline-offset-4 hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Contoh belanja stok</button>
              <button type="button" onClick={() => aturPesan(perintahHarga)} className="min-h-11 cursor-pointer rounded-lg px-2 text-sm font-semibold text-blue-100 underline underline-offset-4 hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Contoh ubah harga</button>
            </>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {bisaLanjut && (
            <button type="button" onClick={() => kirim(pesan, true)} disabled={sibuk || !pesan.trim()} className="min-h-11 cursor-pointer rounded-lg border border-blue-300 px-3 text-sm font-semibold text-blue-100 hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-default disabled:opacity-70">
              Lanjut bertanya
            </button>
          )}
          <button type="submit" disabled={sibuk || !pesan.trim()} className="min-h-11 cursor-pointer rounded-lg bg-amber-200 px-4 text-sm font-bold text-blue-950 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-default disabled:opacity-70">
            Jalankan
          </button>
        </div>
      </div>
    </form>
  );
}
