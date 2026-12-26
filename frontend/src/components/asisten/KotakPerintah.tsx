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
    kirim(pesan, bisaLanjut);
  }

  function padaTombol(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (!sibuk && pesan.trim()) {
        kirim(pesan, bisaLanjut);
      }
    }
  }

  return (
    <form
      onSubmit={jalankan}
      className="rounded-2xl border border-aksen/40 bg-permukaan/95 p-2 shadow-[0_-12px_28px_-14px_rgb(0_0_0/0.9)] transition-colors focus-within:border-aksen sm:p-2.5"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor="perintah-asisten" className="sr-only">
          Perintah untuk Asisten
        </label>
        <div className="gulir-sembunyi flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            disabled={sibuk}
            onClick={() => kirim(perintahStok, bisaLanjut)}
            className="min-h-7 shrink-0 cursor-pointer rounded-lg border border-aksen/35 bg-aksen-muda px-2.5 text-[11px] font-bold text-aksen transition-colors hover:bg-aksen/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen disabled:cursor-default disabled:opacity-45"
          >
            {perintahStok}
          </button>
          {process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && (
            <>
              <button
                type="button"
                onClick={() => aturPesan(perintahBelanja)}
                className="min-h-7 shrink-0 cursor-pointer rounded-lg border border-garis bg-halus px-2.5 text-[11px] font-semibold text-tinta transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen"
              >
                Contoh belanja stok
              </button>
              <button
                type="button"
                onClick={() => aturPesan(perintahHarga)}
                className="min-h-7 shrink-0 cursor-pointer rounded-lg border border-garis bg-halus px-2.5 text-[11px] font-semibold text-tinta transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen"
              >
                Contoh ubah harga
              </button>
            </>
          )}
        </div>
        <span className="hidden shrink-0 text-[11px] text-redup md:inline">
          Enter kirim · Shift+Enter baris baru
        </span>
      </div>

      <div className="flex items-end gap-2 rounded-xl border border-garis bg-latar p-1.5 focus-within:border-aksen/70">
        <textarea
          id="perintah-asisten"
          value={pesan}
          onChange={(event) => aturPesan(event.target.value)}
          onKeyDown={padaTombol}
          placeholder="Tanya stok, agen, atau belanja stok…"
          rows={1}
          className="gulir-sembunyi block max-h-24 min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm leading-snug text-tinta placeholder:text-zinc-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={sibuk || !pesan.trim()}
          className="tombol-utama min-h-9 shrink-0 px-4 text-xs sm:text-sm"
        >
          Jalankan
        </button>
      </div>
    </form>
  );
}
