import { useRef, useState, type FormEvent } from "react";
import { api, ErrorApi } from "@/lib/api";
import { objek } from "@/lib/asisten";
import { formatRupiah } from "@/lib/format";
import type { AksiTertunda, ItemPesanan } from "@/lib/types";

function barangPesanan(nilai: unknown): nilai is ItemPesanan {
  const item = objek(nilai);
  return Boolean(item && typeof item.produk_id === "string" && typeof item.nama === "string" && typeof item.satuan === "string" &&
    typeof item.jumlah === "number" && typeof item.harga_beli === "number" && typeof item.alasan === "string");
}

const tombol = "min-h-11 cursor-pointer rounded-lg px-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-default disabled:opacity-65";

export default function KartuPersetujuan({ aksi, lanjutkan }: { aksi: AksiTertunda; lanjutkan: () => void }) {
  const argumen = objek(aksi.argumen) ?? {};
  const pesanan = aksi.tool === "kirim_pesanan";
  const items = Array.isArray(argumen.items) ? argumen.items.filter(barangPesanan) : [];
  const namaPenyalur = typeof argumen.nama_penyalur === "string" ? argumen.nama_penyalur : null;
  const budget = typeof argumen.budget === "number" ? argumen.budget : null;
  const ongkir = typeof argumen.ongkir === "number" ? argumen.ongkir : null;
  const hargaLama = typeof argumen.harga_lama === "number" ? argumen.harga_lama : null;
  const hargaBaru = typeof argumen.harga_baru === "number" ? argumen.harga_baru : null;
  const nama = typeof argumen.nama === "string" ? argumen.nama : null;
  const alasanHarga = typeof argumen.alasan === "string" ? argumen.alasan : null;
  const lengkap = pesanan
    ? namaPenyalur !== null && ongkir !== null && items.length > 0 && items.length === (argumen.items as unknown[]).length
    : nama !== null && hargaLama !== null && hargaBaru !== null && alasanHarga !== null;
  const [mode, aturMode] = useState<"ubah" | "tolak" | null>(null);
  const [jumlah, aturJumlah] = useState<Record<string, string>>({});
  const [alasan, aturAlasan] = useState("");
  const [memproses, aturMemproses] = useState(false);
  const [diputuskan, aturDiputuskan] = useState(false);
  const [pesan, aturPesan] = useState("");
  const terkunci = useRef(false);
  const inputAlasan = useRef<HTMLTextAreaElement>(null);
  const subtotal = items.reduce((nilai, item) =>
    nilai + (mode === "ubah" ? Number(jumlah[item.produk_id] ?? item.jumlah) : item.jumlah) * item.harga_beli, 0);
  const total = ongkir === null ? null : subtotal + ongkir;
  const nonaktif = memproses || diputuskan || aksi.status !== "menunggu";

  function ubahMode(berikutnya: typeof mode) {
    aturMode(berikutnya);
    aturPesan("");
    if (berikutnya !== "ubah") aturJumlah({});
  }

  async function kirim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (terkunci.current || nonaktif) return;
    const tolak = mode === "tolak";
    if (tolak && !alasan.trim()) {
      aturPesan("Alasan penolakan wajib diisi");
      inputAlasan.current?.focus();
      return;
    }
    if (!tolak && !lengkap) return;

    terkunci.current = true;
    aturMemproses(true);
    aturPesan("");
    try {
      const isi = tolak ? { alasan: alasan.trim() } : mode === "ubah"
        ? { jumlah: items.map((item) => ({
          produk_id: item.produk_id, jumlah: Number(jumlah[item.produk_id] ?? item.jumlah),
        })) }
        : {};
      await api(`/api/aksi/${encodeURIComponent(aksi.id)}/${tolak ? "tolak" : "setujui"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isi),
      });
      lanjutkan();
    } catch (gagal) {
      aturPesan(gagal instanceof Error ? gagal.message : "Keputusan gagal disimpan");
      aturDiputuskan(gagal instanceof ErrorApi && gagal.status === 409);
      terkunci.current = false;
      aturMemproses(false);
    }
  }

  return (
    <section id="persetujuan-asisten" tabIndex={-1} aria-labelledby="judul-persetujuan" className="min-w-0 scroll-mt-4 overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
      <header className="flex flex-wrap items-center justify-between gap-2 bg-blue-950 px-4 py-4 text-white sm:px-5">
        <h2 id="judul-persetujuan" className="font-judul text-xl font-bold">{pesanan ? "Kirim pesanan stok" : "Ubah harga jual"}</h2>
        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-950">Menunggu persetujuan</span>
      </header>
      <form onSubmit={kirim} noValidate className="space-y-4 p-4 sm:p-5" aria-busy={memproses}>
        {!lengkap && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">Rincian aksi belum lengkap untuk disetujui.</p>}
        {pesanan ? (
          <>
            <dl className="rounded-xl bg-blue-50 px-3 py-2">
              <dt className="text-xs font-semibold text-slate-700">Agen tujuan</dt>
              <dd className="mt-0.5 font-bold text-blue-950">{namaPenyalur ?? "Belum tersedia"}</dd>
            </dl>
            <ul className="divide-y divide-stone-200">
              {items.map((item) => (
                <li key={item.produk_id} className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-bold text-blue-950 wrap-anywhere">{item.nama}</p>
                    <p className="mt-0.5 text-slate-700 wrap-anywhere">{item.alasan}</p>
                    <p className="mt-1 text-slate-800 tabular-nums">{mode === "ubah" ? `${formatRupiah(item.harga_beli)} per ${item.satuan}` : `${item.jumlah} ${item.satuan} × ${formatRupiah(item.harga_beli)}`}</p>
                  </div>
                  {mode === "ubah" && (
                    <label className="text-xs font-semibold text-blue-950">
                      Jumlah <span className="sr-only">{item.nama}</span>
                      <input type="number" inputMode="numeric" min="1" step="1" readOnly={nonaktif} value={jumlah[item.produk_id] ?? item.jumlah}
                        onChange={(event) => { aturJumlah({ ...jumlah, [item.produk_id]: event.target.value }); aturPesan(""); }}
                        className="mt-1 block min-h-11 w-24 rounded-lg border border-stone-300 px-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700" />
                    </label>
                  )}
                </li>
              ))}
            </ul>
            <dl className="grid grid-cols-2 gap-2 rounded-xl bg-blue-50 p-3 text-blue-950 tabular-nums">
              <div><dt className="text-xs font-semibold">Subtotal</dt><dd className="font-bold wrap-anywhere">{formatRupiah(subtotal)}</dd></div>
              <div><dt className="text-xs font-semibold">Ongkir</dt><dd className="font-bold wrap-anywhere">{ongkir === null ? "—" : formatRupiah(ongkir)}</dd></div>
              <div><dt className="text-xs font-semibold">Total pesanan</dt><dd className="text-lg font-bold wrap-anywhere">{total === null ? "—" : formatRupiah(total)}</dd></div>
              <div><dt className="text-xs font-semibold">Anggaran</dt><dd className="font-bold wrap-anywhere">{budget === null ? "Tanpa batas anggaran" : formatRupiah(budget)}</dd></div>
            </dl>
          </>
        ) : (
          <>
            <p className="font-bold text-blue-950">{nama ?? "Nama barang belum tersedia"}</p>
            <dl className="grid grid-cols-2 gap-2 rounded-xl bg-blue-50 p-3 tabular-nums">
              <div><dt className="text-xs font-semibold">Harga lama</dt><dd className="font-bold">{hargaLama === null ? "—" : formatRupiah(hargaLama)}</dd></div>
              <div><dt className="text-xs font-semibold">Harga baru</dt><dd className="font-bold">{hargaBaru === null ? "—" : formatRupiah(hargaBaru)}</dd></div>
            </dl>
            <p className="text-sm text-slate-700">{alasanHarga}</p>
          </>
        )}
        {mode === "tolak" && (
          <div>
            <label htmlFor="alasan-tolak" className="text-sm font-bold">Alasan penolakan</label>
            <textarea id="alasan-tolak" ref={inputAlasan} rows={2} required readOnly={nonaktif} value={alasan}
              onChange={(event) => { aturAlasan(event.target.value); aturPesan(""); }}
              className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700" />
          </div>
        )}
        {pesan && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-900">{pesan}</p>}
        {diputuskan && <button type="button" onClick={lanjutkan} className={`${tombol} border border-blue-200 text-blue-900 hover:bg-blue-50`}>Muat ulang status</button>}
        <div className="flex flex-wrap justify-end gap-2">
          {mode === null && <button type="button" disabled={nonaktif} onClick={() => ubahMode("tolak")} className={`${tombol} border border-red-200 text-red-800 hover:bg-red-50`}>Tolak</button>}
          {mode === null && pesanan && lengkap && <button type="button" disabled={nonaktif} onClick={() => ubahMode("ubah")} className={`${tombol} border border-blue-200 text-blue-900 hover:bg-blue-50`}>Ubah jumlah</button>}
          {mode !== null && <button type="button" disabled={nonaktif} onClick={() => ubahMode(null)} className={`${tombol} border border-stone-300 text-slate-800 hover:bg-stone-100`}>Batal</button>}
          <button type="submit" disabled={nonaktif || (mode !== "tolak" && !lengkap)} className={`${tombol} text-white ${mode === "tolak" ? "bg-red-800 hover:bg-red-900" : "bg-blue-900 hover:bg-blue-950"}`}>
            {memproses ? "Memproses..." : mode === "tolak" ? "Kirim penolakan" : "Setujui"}
          </button>
        </div>
      </form>
    </section>
  );
}
