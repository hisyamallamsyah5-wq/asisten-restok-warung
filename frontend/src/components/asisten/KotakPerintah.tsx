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
    <form
      onSubmit={jalankan}
      className="kartu space-y-3 p-3.5 shadow-[0_12px_36px_-16px_rgb(0_0_0/0.8)] sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="perintah-asisten" className="text-xs font-bold tracking-wide text-redup uppercase">
          Perintah untuk Asisten
        </label>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={sibuk}
            onClick={() => kirim(perintahStok, false)}
            className="min-h-11 cursor-pointer rounded-xl border border-aksen/35 bg-aksen-muda px-3 text-xs font-bold text-aksen transition-colors hover:bg-aksen/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen disabled:cursor-default disabled:opacity-45"
          >
            {perintahStok}
          </button>
          {process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && (
            <>
              <button
                type="button"
                onClick={() => aturPesan(perintahBelanja)}
                className="min-h-11 cursor-pointer rounded-xl border border-garis bg-halus px-3 text-xs font-semibold text-tinta transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen"
              >
                Contoh belanja stok
              </button>
              <button
                type="button"
                onClick={() => aturPesan(perintahHarga)}
                className="min-h-11 cursor-pointer rounded-xl border border-garis bg-halus px-3 text-xs font-semibold text-tinta transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen"
              >
                Contoh ubah harga
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
        <textarea
          id="perintah-asisten"
          value={pesan}
          onChange={(event) => aturPesan(event.target.value)}
          placeholder={perintahBelanja}
          rows={3}
          className="kolom min-h-24 flex-1 resize-y py-3 text-base"
        />
        <div className="flex flex-wrap justify-end gap-2 sm:shrink-0">
          {bisaLanjut && (
            <button
              type="button"
              onClick={() => kirim(pesan, true)}
              disabled={sibuk || !pesan.trim()}
              className="tombol-kedua"
            >
              Lanjut bertanya
            </button>
          )}
          <button type="submit" disabled={sibuk || !pesan.trim()} className="tombol-utama min-w-28">
            Jalankan
          </button>
        </div>
      </div>
    </form>
  );
}
