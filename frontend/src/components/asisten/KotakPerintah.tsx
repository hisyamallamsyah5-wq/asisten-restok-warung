import type { FormEvent, KeyboardEvent } from "react";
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

  function padaTombol(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (!sibuk && pesan.trim()) {
        kirim(pesan, false);
      }
    }
  }

  return (
    <form
      onSubmit={jalankan}
      className="rounded-2xl border border-aksen/40 bg-permukaan p-3 shadow-[0_-12px_32px_-16px_rgb(0_0_0/0.85)] transition-colors focus-within:border-aksen sm:p-3.5"
    >
      <div className="mb-2 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
        <label htmlFor="perintah-asisten" className="text-[11px] font-bold tracking-wide text-redup uppercase">
          Perintah untuk Asisten
        </label>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <button
            type="button"
            disabled={sibuk}
            onClick={() => kirim(perintahStok, false)}
            className="min-h-8 shrink-0 cursor-pointer rounded-lg border border-aksen/35 bg-aksen-muda px-2.5 text-xs font-bold text-aksen transition-colors hover:bg-aksen/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen disabled:cursor-default disabled:opacity-45 sm:min-h-9"
          >
            {perintahStok}
          </button>
          {process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && (
            <>
              <button
                type="button"
                onClick={() => aturPesan(perintahBelanja)}
                className="min-h-8 shrink-0 cursor-pointer rounded-lg border border-garis bg-halus px-2.5 text-xs font-semibold text-tinta transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen sm:min-h-9"
              >
                Contoh belanja stok
              </button>
              <button
                type="button"
                onClick={() => aturPesan(perintahHarga)}
                className="min-h-8 shrink-0 cursor-pointer rounded-lg border border-garis bg-halus px-2.5 text-xs font-semibold text-tinta transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen sm:min-h-9"
              >
                Contoh ubah harga
              </button>
            </>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-garis bg-latar p-2 focus-within:border-aksen/70">
        <textarea
          id="perintah-asisten"
          value={pesan}
          onChange={(event) => aturPesan(event.target.value)}
          onKeyDown={padaTombol}
          placeholder={perintahBelanja}
          rows={2}
          className="block max-h-36 min-h-11 w-full resize-none bg-transparent px-2 py-1 text-sm leading-relaxed text-tinta placeholder:text-zinc-500 focus:outline-none sm:min-h-13 sm:text-base"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-garis/80 pt-2">
          <span className="hidden text-[11px] font-medium text-redup sm:inline">
            Enter untuk kirim · Shift+Enter baris baru
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {bisaLanjut && (
              <button
                type="button"
                onClick={() => kirim(pesan, true)}
                disabled={sibuk || !pesan.trim()}
                className="tombol-kedua min-h-10 px-3.5 text-xs sm:text-sm"
              >
                Lanjut bertanya
              </button>
            )}
            <button type="submit" disabled={sibuk || !pesan.trim()} className="tombol-utama min-h-10 min-w-26 px-4 text-xs sm:text-sm">
              Jalankan
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
