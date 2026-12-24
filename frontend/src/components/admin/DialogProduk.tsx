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
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-garis bg-permukaan p-0 text-tinta shadow-2xl backdrop:bg-black/75"
    >
      <h2 id="judul-dialog-produk" className="border-b border-garis bg-halus px-6 py-4 font-judul text-xl font-extrabold text-tinta">{judul}</h2>
      <form onSubmit={simpan} noValidate aria-busy={memproses} className="space-y-4 p-6">
        {tindakan.jenis === "terima" ? (
          <>
            <p id="rincian-dialog-produk" className="rounded-xl bg-halus p-3.5 text-sm text-redup">
              <strong className="font-bold text-tinta">{tindakan.produk.nama}</strong>
              <span className="mt-1 block">Stok sekarang {tindakan.produk.stok} {tindakan.produk.satuan}</span>
            </p>
            <div>
              <label htmlFor="jumlah-stok" className="text-sm font-bold text-tinta">Jumlah</label>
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
                className="kolom mt-1.5 tabular-nums"
              />
            </div>
          </>
        ) : (
          <p id="rincian-dialog-produk" className="rounded-xl border border-aksen/35 bg-aksen-muda p-4 text-sm leading-relaxed font-medium text-aksen">
            {tindakan.jenis === "hapus"
              ? `${tindakan.produk.nama} akan dihapus dari daftar jual. Struk transaksi sebelumnya tetap tersedia.`
              : "Stok kembali ke data awal. Transaksi dan struk demo yang sudah dibuat akan dihapus."}
          </p>
        )}
        {error && <p id="error-produk" role="alert" className="rounded-xl border border-rose-900/70 bg-bahaya-latar p-3 text-sm font-semibold text-bahaya">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button type="button" disabled={memproses} onClick={() => dialog.current?.close()} className="tombol-kedua">
            Batal
          </button>
          <button
            type="submit"
            disabled={memproses}
            className={tindakan.jenis !== "terima"
              ? "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-rose-700 px-4 text-sm font-bold text-white transition-transform hover:-translate-y-0.5 hover:bg-rose-600 active:scale-97 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bahaya disabled:opacity-45"
              : "tombol-utama"}
          >
            {memproses ? "Memproses…" : { terima: "Simpan stok", hapus: "Ya, hapus produk", reset: "Ya, reset data demo" }[tindakan.jenis]}
          </button>
        </div>
      </form>
    </dialog>
  );
}
