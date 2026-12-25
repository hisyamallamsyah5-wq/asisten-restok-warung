import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import type { Keranjang } from "@/lib/keranjang";
import type { StrukLengkap } from "@/lib/types";

type Metode = StrukLengkap["metode"];
type HasilBayar = Pick<StrukLengkap, "nomor_struk" | "total" | "kembalian">;

type PropertiDialog = {
  keranjang: Keranjang;
  tutup: () => void;
  selesai: (nomor: string) => void;
};

export default function DialogBayar({ keranjang, tutup, selesai }: PropertiDialog) {
  const dialog = useRef<HTMLDialogElement>(null);
  const sedangMengirim = useRef(false);
  const [metode, aturMetode] = useState<Metode>("tunai");
  const [tunai, aturTunai] = useState("");
  const [memproses, aturMemproses] = useState(false);
  const [pesan, aturPesan] = useState("");
  const uangDiterima = metode === "tunai" ? Number(tunai) : keranjang.total;
  const validTunai = Number.isSafeInteger(uangDiterima) && uangDiterima >= keranjang.total;

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  async function simpan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sedangMengirim.current) return;
    if (!validTunai) {
      aturPesan("Uang kurang");
      return;
    }

    sedangMengirim.current = true;
    aturMemproses(true);
    aturPesan("");
    try {
      const hasil = await api<HasilBayar>("/api/transaksi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: keranjang.items.map(({ produk, jumlah }) => ({ produk_id: produk.id, jumlah })),
          metode,
          uang_diterima: uangDiterima,
        }),
      });
      selesai(hasil.nomor_struk);
    } catch (error) {
      aturPesan(error instanceof Error ? error.message : "Gagal menyimpan transaksi");
      sedangMengirim.current = false;
      aturMemproses(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="judul-pembayaran"
      onClose={tutup}
      onCancel={(event) => { if (sedangMengirim.current) event.preventDefault(); }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-garis bg-permukaan p-0 text-tinta shadow-2xl backdrop:bg-black/75"
    >
      <div className="border-b border-garis bg-halus px-6 py-4 text-tinta">
        <h2 id="judul-pembayaran" className="font-judul text-xl font-extrabold">Pembayaran</h2>
        <div className="mt-1.5 flex items-baseline justify-between gap-2 text-redup">
          <span className="text-sm font-medium">Total belanja</span>
          <strong className="font-judul text-2xl font-extrabold text-aksen tabular-nums">{formatRupiah(keranjang.total)}</strong>
        </div>
      </div>

      <form className="space-y-4 p-6" onSubmit={simpan} noValidate>
        <fieldset disabled={memproses} className="space-y-4 disabled:opacity-75">
          <fieldset>
            <legend className="mb-2 text-sm font-bold text-tinta">Metode pembayaran</legend>
            <div className="grid grid-cols-2 gap-2.5">
              {(["tunai", "non_tunai"] as const).map((pilihan) => (
                <label key={pilihan} className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border border-garis bg-latar px-3.5 text-sm font-semibold transition-colors has-checked:border-aksen has-checked:bg-aksen-muda">
                  <input
                    type="radio"
                    name="metode"
                    value={pilihan}
                    checked={metode === pilihan}
                    onChange={() => { aturMetode(pilihan); aturPesan(""); }}
                    className="accent-aksen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen"
                  />
                  {pilihan === "tunai" ? "Tunai" : "Non-tunai"}
                </label>
              ))}
            </div>
          </fieldset>

          {metode === "tunai" && (
            <div className="space-y-2.5">
              <label htmlFor="uang-diterima" className="block text-sm font-bold text-tinta">Uang diterima</label>
              <input
                id="uang-diterima"
                inputMode="numeric"
                value={tunai}
                placeholder="Masukkan nominal"
                onChange={(event) => {
                  aturTunai(event.target.value.replace(/\D/g, ""));
                  aturPesan("");
                }}
                className="kolom tabular-nums"
              />
              <div className="flex flex-wrap gap-2" role="group" aria-label="Nominal cepat">
                {[
                  { label: "Uang pas", nominal: keranjang.total },
                  { label: formatRupiah(50000), nominal: 50000 },
                  { label: formatRupiah(100000), nominal: 100000 },
                ]
                  .filter(({ nominal }) => nominal >= keranjang.total)
                  .map(({ label, nominal }) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => { aturTunai(String(nominal)); aturPesan(""); }}
                      className="tombol-kedua text-xs sm:text-sm"
                    >
                      {label}
                    </button>
                  ))}
              </div>
            </div>
          )}
        </fieldset>

        {metode === "tunai" && (
          <div aria-live="polite" className="flex items-baseline justify-between gap-2 rounded-xl bg-halus px-4 py-3 text-sm font-bold text-tinta">
            <span>Kembalian</span>
            <span className="font-judul text-lg font-extrabold text-aksen tabular-nums">{formatRupiah(validTunai ? uangDiterima - keranjang.total : 0)}</span>
          </div>
        )}
        {pesan && <p role="alert" className="rounded-xl border border-rose-900/70 bg-bahaya-latar p-3 text-sm font-semibold text-bahaya">{pesan}</p>}

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button type="button" disabled={memproses} onClick={() => dialog.current?.close()} className="tombol-kedua">
            Kembali
          </button>
          <button type="submit" disabled={memproses} className="tombol-utama">
            {memproses ? "Menyimpan…" : "Simpan transaksi"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
