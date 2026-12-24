import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Produk } from "@/lib/types";

export type TindakanProduk = { jenis: "terima" | "hapus"; produk: Produk } | { jenis: "reset" };

type PropertiDialog = {
  tindakan: TindakanProduk;
  tutup: () => void;
  terima: (produk: Produk, jumlah: number) => Promise<void>;
  reset: () => Promise<void>;
  hapus: (produk: Produk) => Promise<void>;
};

export default function DialogProduk({ tindakan, tutup, terima, reset, hapus }: PropertiDialog) {
  const dialog = useRef<HTMLDialogElement>(null);
  const kolomJumlah = useRef<HTMLInputElement>(null);
  const sedangMengirim = useRef(false);
  const [jumlah, aturJumlah] = useState("");
  const [error, aturError] = useState("");
  const [jumlahTidakValid, aturJumlahTidakValid] = useState(false);
  const [memproses, aturMemproses] = useState(false);
  const judul = { terima: "Barang diterima", hapus: "Hapus produk", reset: "Reset data demo" }[tindakan.jenis];

  useEffect(() => { dialog.current?.showModal(); }, []);

  async function simpan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sedangMengirim.current) return;

    const angka = kolomJumlah.current?.valueAsNumber ?? NaN;
    if (tindakan.jenis === "terima" && (!Number.isSafeInteger(angka) || angka <= 0)) {
      aturError("Jumlah harus berupa bilangan bulat lebih dari 0");
      aturJumlahTidakValid(true);
      kolomJumlah.current?.focus();
      return;
    }

    sedangMengirim.current = true;
    aturMemproses(true);
    aturError("");
    try {
      if (tindakan.jenis === "terima") await terima(tindakan.produk, angka);
      else if (tindakan.jenis === "hapus") await hapus(tindakan.produk);
      else await reset();
      dialog.current?.close();
    } catch (gagal) {
      aturError(gagal instanceof Error ? gagal.message : "Gagal menyimpan perubahan");
      sedangMengirim.current = false;
      aturMemproses(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="judul-dialog-produk"
      aria-describedby="rincian-dialog-produk"
      onClose={tutup}
      onCancel={(event) => { if (sedangMengirim.current) event.preventDefault(); }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-stone-200 bg-white p-0 text-slate-950 shadow-xl backdrop:bg-blue-950/55"
    >
      <h2 id="judul-dialog-produk" className="bg-blue-950 px-5 py-4 font-judul text-xl font-bold text-white">{judul}</h2>
      <form onSubmit={simpan} noValidate aria-busy={memproses} className="space-y-4 p-5">
        {tindakan.jenis === "terima" ? (
          <>
            <p id="rincian-dialog-produk" className="text-sm text-slate-700">
              <strong className="text-blue-950">{tindakan.produk.nama}</strong>
              <span className="mt-1 block">Stok sekarang {tindakan.produk.stok} {tindakan.produk.satuan}</span>
            </p>
            <div>
              <label htmlFor="jumlah-stok" className="text-sm font-semibold">Jumlah</label>
              <input
                id="jumlah-stok"
                ref={kolomJumlah}
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                required
                readOnly={memproses}
                value={jumlah}
                onChange={(event) => { aturJumlah(event.target.value); aturError(""); aturJumlahTidakValid(false); }}
                aria-invalid={jumlahTidakValid}
                aria-describedby={jumlahTidakValid ? "error-produk" : undefined}
                className="mt-2 min-h-12 w-full rounded-xl border border-stone-300 px-3 text-base tabular-nums aria-invalid:border-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              />
            </div>
          </>
        ) : (
          <p id="rincian-dialog-produk" className="rounded-xl bg-amber-50 p-3 text-sm leading-relaxed text-amber-950">
            {tindakan.jenis === "hapus"
              ? `${tindakan.produk.nama} akan dihapus dari daftar jual. Struk transaksi sebelumnya tetap tersedia.`
              : "Stok kembali ke data awal. Transaksi dan struk demo yang sudah dibuat akan dihapus."}
          </p>
        )}
        {error && <p id="error-produk" role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-900">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={memproses}
            onClick={() => dialog.current?.close()}
            className="min-h-11 cursor-pointer rounded-xl border border-stone-300 px-4 text-sm font-semibold hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-default disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={memproses}
            className={`min-h-11 cursor-pointer rounded-xl px-4 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default disabled:opacity-70 ${tindakan.jenis !== "terima" ? "bg-red-800 hover:bg-red-900 focus-visible:outline-red-700" : "bg-blue-900 hover:bg-blue-950 focus-visible:outline-blue-700"}`}
          >
            {memproses ? "Memproses…" : { terima: "Simpan stok", hapus: "Ya, hapus produk", reset: "Ya, reset data demo" }[tindakan.jenis]}
          </button>
        </div>
      </form>
    </dialog>
  );
}
