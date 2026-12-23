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
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-stone-200 bg-white p-0 text-slate-950 shadow-xl backdrop:bg-blue-950/55"
    >
      <div className="bg-blue-950 px-5 py-4 text-white sm:px-6">
        <h2 id="judul-pembayaran" className="font-judul text-xl font-bold">Pembayaran</h2>
        <div className="mt-2 flex items-baseline justify-between gap-2 text-blue-100">
          <span>Total belanja</span>
          <strong className="text-xl text-white tabular-nums">{formatRupiah(keranjang.total)}</strong>
        </div>
      </div>

      <form className="space-y-4 p-5 sm:p-6" onSubmit={simpan} noValidate>
        <fieldset disabled={memproses} className="space-y-4 disabled:opacity-75">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Metode pembayaran</legend>
            <div className="grid grid-cols-2 gap-2">
              {(["tunai", "non_tunai"] as const).map((pilihan) => (
                <label key={pilihan} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-stone-300 px-3 text-sm font-semibold has-checked:border-blue-700 has-checked:bg-blue-50">
                  <input
                    type="radio"
                    name="metode"
                    value={pilihan}
                    checked={metode === pilihan}
                    onChange={() => { aturMetode(pilihan); aturPesan(""); }}
                    className="accent-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                  />
                  {pilihan === "tunai" ? "Tunai" : "Non-tunai"}
                </label>
              ))}
            </div>
          </fieldset>

          {metode === "tunai" && (
            <div className="space-y-2">
              <label htmlFor="uang-diterima" className="block text-sm font-semibold">Uang diterima</label>
              <input
                id="uang-diterima"
                inputMode="numeric"
                value={tunai}
                placeholder="Masukkan nominal"
                onChange={(event) => {
                  aturTunai(event.target.value.replace(/\D/g, ""));
                  aturPesan("");
                }}
                className="min-h-12 w-full rounded-xl border border-stone-300 px-3 text-base tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              />
              <div className="flex flex-wrap gap-2" role="group" aria-label="Nominal cepat">
                {[
                  { label: "Uang pas", nominal: keranjang.total },
                  { label: formatRupiah(50000), nominal: 50000 },
                  { label: formatRupiah(100000), nominal: 100000 },
                ].map(({ label, nominal }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => { aturTunai(String(nominal)); aturPesan(""); }}
                    className="min-h-11 cursor-pointer rounded-lg border border-blue-200 bg-blue-50 px-2.5 text-sm font-semibold text-blue-900 hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </fieldset>

        {metode === "tunai" && (
          <div aria-live="polite" className="flex justify-between gap-2 rounded-xl bg-blue-50 p-3 text-sm font-semibold text-blue-950">
            <span>Kembalian</span>
            <span className="tabular-nums">{formatRupiah(validTunai ? uangDiterima - keranjang.total : 0)}</span>
          </div>
        )}
        {pesan && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-900">{pesan}</p>}

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={memproses}
            onClick={() => dialog.current?.close()}
            className="min-h-11 cursor-pointer rounded-xl border border-stone-300 px-4 text-sm font-semibold hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-default disabled:opacity-60"
          >
            Kembali
          </button>
          <button
            type="submit"
            disabled={memproses}
            className="min-h-11 cursor-pointer rounded-xl bg-blue-900 px-4 text-sm font-bold text-white hover:bg-blue-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-default disabled:opacity-70"
          >
            {memproses ? "Menyimpan…" : "Simpan transaksi"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
