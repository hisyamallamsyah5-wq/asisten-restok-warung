import { useEffect, useRef, useState, type FormEvent } from "react";
import GambarProduk from "@/components/tampilan/GambarProduk";
import AngkaBergerak from "@/components/tampilan/AngkaBergerak";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";
import { api, ErrorApi } from "@/lib/api";
import { objek } from "@/lib/asisten";
import { formatRupiah } from "@/lib/format";
import type { AksiTertunda, ItemPesanan } from "@/lib/types";

function jumlahValid(nilai: string): boolean {
  const bersih = nilai.trim();
  if (!/^[1-9]\d*$/.test(bersih)) return false;
  return Number.isSafeInteger(Number(bersih));
}

function barangPesanan(nilai: unknown): nilai is ItemPesanan {
  const item = objek(nilai);
  return Boolean(item && typeof item.produk_id === "string" && typeof item.nama === "string" && typeof item.satuan === "string" &&
    typeof item.jumlah === "number" && typeof item.harga_beli === "number" && typeof item.alasan === "string");
}

export default function KartuPersetujuan({ aksi, lanjutkan }: { aksi: AksiTertunda; lanjutkan: () => void }) {
  const gerak = useBisaAnimasi();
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
  const [melipat, aturMelipat] = useState(false);
  const [diputuskan, aturDiputuskan] = useState(false);
  const [pesan, aturPesan] = useState("");
  const terkunci = useRef(false);
  const timerLipat = useRef<number | null>(null);
  const inputAlasan = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    return () => {
      if (timerLipat.current !== null) {
        window.clearTimeout(timerLipat.current);
      }
    };
  }, []);
  const semuaJumlahValid = mode !== "ubah" || items.every((item) => jumlahValid(jumlah[item.produk_id] ?? String(item.jumlah)));
  const subtotal = items.reduce((nilai, item) => {
    if (mode !== "ubah") return nilai + item.jumlah * item.harga_beli;
    const teks = jumlah[item.produk_id] ?? String(item.jumlah);
    const angka = jumlahValid(teks) ? Number(teks) : 0;
    return nilai + angka * item.harga_beli;
  }, 0);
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
    if (mode === "ubah" && !semuaJumlahValid) {
      aturPesan("Jumlah setiap barang harus bilangan bulat minimal 1.");
      return;
    }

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
      if (!tolak && gerak) {
        aturMelipat(true);
        timerLipat.current = window.setTimeout(() => {
          timerLipat.current = null;
          lanjutkan();
        }, 740);
      } else {
        lanjutkan();
      }
    } catch (gagal) {
      aturPesan(gagal instanceof Error ? gagal.message : "Keputusan gagal disimpan");
      aturDiputuskan(gagal instanceof ErrorApi && gagal.status === 409);
      terkunci.current = false;
      aturMemproses(false);
    }
  }

  return (
    <div className={`relative ${melipat ? "pointer-events-none" : ""}`}>
      {melipat && (
        <div
          aria-hidden="true"
          className="kardus-masuk pointer-events-none absolute inset-x-0 top-6 z-20 flex justify-center"
        >
          <div className="flex items-center gap-2 rounded-xl border border-aksen bg-[#12100a] px-3.5 py-2 text-xs font-extrabold text-aksen">
            <svg viewBox="0 0 28 28" className="size-6">
              <polygon points="4,11 14,16 14,25 4,20" fill="#eab308" stroke="#0a0a0c" strokeWidth="1" />
              <polygon points="14,16 24,11 24,20 14,25" fill="#a16207" stroke="#0a0a0c" strokeWidth="1" />
              <polygon points="14,6 24,11 14,16 4,11" fill="#fde047" stroke="#0a0a0c" strokeWidth="1" />
            </svg>
            Pesanan masuk ke rak
          </div>
        </div>
      )}
      <section
        id="persetujuan-asisten"
        tabIndex={-1}
        aria-labelledby="judul-persetujuan"
        className={`kartu min-w-0 scroll-mt-6 overflow-hidden border-aksen/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen ${melipat ? "kartu-lipat" : ""}`}
      >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-garis bg-aksen-muda px-5 py-5 text-tinta">
        <h2 id="judul-persetujuan" className="font-judul text-lg font-bold sm:text-xl">
          {pesanan ? "Kirim pesanan stok" : "Ubah harga jual"}
        </h2>
        <span className="rounded-full bg-aksen px-3 py-1 text-xs font-extrabold text-di-aksen">
          Menunggu persetujuan
        </span>
      </header>

      <form onSubmit={kirim} noValidate className="space-y-4 p-5" aria-busy={memproses}>
        {!lengkap && (
          <p className="rounded-xl border border-aksen/35 bg-aksen-muda p-3 text-sm font-semibold text-aksen">
            Rincian aksi belum lengkap untuk disetujui.
          </p>
        )}

        {pesanan ? (
          <>
            <dl className="rounded-xl bg-halus px-4 py-3">
              <dt className="text-xs font-semibold text-redup">Agen tujuan</dt>
              <dd className="mt-0.5 font-judul text-base font-bold text-tinta">{namaPenyalur ?? "Belum tersedia"}</dd>
            </dl>
            <ul className="divide-y divide-garis">
              {items.map((item) => (
                <li key={item.produk_id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <GambarProduk kunci={item.produk_id} nama={item.nama} kategori="" ukuran={48} className="rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-tinta wrap-anywhere">{item.nama}</p>
                      <p className="mt-0.5 text-redup wrap-anywhere">{item.alasan}</p>
                      <p className="mt-1 font-semibold text-tinta tabular-nums">
                        {mode === "ubah" ? `${formatRupiah(item.harga_beli)} per ${item.satuan}` : `${item.jumlah} ${item.satuan} × ${formatRupiah(item.harga_beli)}`}
                      </p>
                    </div>
                  </div>
                  {mode === "ubah" && (
                    <label className="text-xs font-bold text-tinta">
                      Jumlah <span className="sr-only">{item.nama}</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min="1"
                        step="1"
                        readOnly={nonaktif}
                        value={jumlah[item.produk_id] ?? item.jumlah}
                        onChange={(event) => { aturJumlah({ ...jumlah, [item.produk_id]: event.target.value }); aturPesan(""); }}
                        className="kolom mt-1 min-h-11 w-24 px-2.5 tabular-nums"
                      />
                    </label>
                  )}
                </li>
              ))}
            </ul>
            <dl className="grid grid-cols-2 gap-3 rounded-xl bg-halus p-4 text-tinta tabular-nums">
              <div><dt className="text-xs font-semibold text-redup">Subtotal</dt><dd className="mt-0.5 font-bold wrap-anywhere">{formatRupiah(subtotal)}</dd></div>
              <div><dt className="text-xs font-semibold text-redup">Ongkir</dt><dd className="mt-0.5 font-bold wrap-anywhere">{ongkir === null ? "—" : formatRupiah(ongkir)}</dd></div>
              <div className="col-span-2 border-t border-garis pt-4"><dt className="text-xs font-semibold text-redup">Total pesanan</dt><dd className="mt-1 font-judul text-3xl font-extrabold text-aksen wrap-anywhere sm:text-4xl">{total === null ? "—" : <AngkaBergerak nilai={total} format={formatRupiah} />}</dd></div>
              <div><dt className="text-xs font-semibold text-redup">Anggaran</dt><dd className="mt-0.5 font-bold wrap-anywhere">{budget === null ? "Tanpa batas anggaran" : formatRupiah(budget)}</dd></div>
              {budget !== null && total !== null && Number.isFinite(total) && <div>
                <dt className="text-xs font-semibold text-redup">Sisa budget</dt>
                <dd className={`mt-0.5 font-bold wrap-anywhere ${budget >= total ? "text-sukses" : "text-bahaya"}`}>{formatRupiah(budget - total)}</dd>
              </div>}
            </dl>
            {mode === "ubah" && !semuaJumlahValid && (
              <p role="alert" className="rounded-xl border border-rose-900/70 bg-bahaya-latar p-3 text-xs font-semibold text-bahaya">
                Jumlah setiap barang harus bilangan bulat minimal 1.
              </p>
            )}
            {mode === "ubah" && <p className="text-xs text-redup">Pratinjau jumlah. Total final dihitung ulang server saat Anda menyetujui.</p>}
          </>
        ) : (
          <>
            <p className="font-judul text-lg font-bold text-tinta">{nama ?? "Nama barang belum tersedia"}</p>
            <dl className="grid grid-cols-2 gap-3 rounded-xl bg-halus p-4 tabular-nums">
              <div><dt className="text-xs font-semibold text-redup">Harga lama</dt><dd className="mt-0.5 font-bold text-tinta">{hargaLama === null ? "—" : formatRupiah(hargaLama)}</dd></div>
              <div><dt className="text-xs font-semibold text-redup">Harga baru</dt><dd className="mt-0.5 font-judul text-lg font-extrabold text-aksen">{hargaBaru === null ? "—" : formatRupiah(hargaBaru)}</dd></div>
            </dl>
            <p className="text-sm leading-relaxed text-redup">{alasanHarga}</p>
          </>
        )}

        {mode === "tolak" && (
          <div>
            <label htmlFor="alasan-tolak" className="text-sm font-bold text-tinta">Alasan penolakan</label>
            <textarea
              id="alasan-tolak"
              ref={inputAlasan}
              rows={2}
              required
              readOnly={nonaktif}
              value={alasan}
              onChange={(event) => { aturAlasan(event.target.value); aturPesan(""); }}
              className="kolom mt-1.5 py-2.5"
            />
          </div>
        )}

        {pesan && <p role="alert" className="rounded-xl border border-rose-900/70 bg-bahaya-latar p-3 text-sm font-semibold text-bahaya">{pesan}</p>}
        {diputuskan && <button type="button" onClick={lanjutkan} className="tombol-kedua">Muat ulang status</button>}

        <div className="flex flex-wrap justify-end gap-2 border-t border-garis pt-4 [&>button]:min-h-12">
          {mode === null && <button type="button" disabled={nonaktif} onClick={() => ubahMode("tolak")} className="tombol-bahaya">Tolak</button>}
          {mode === null && pesanan && lengkap && <button type="button" disabled={nonaktif} onClick={() => ubahMode("ubah")} className="tombol-kedua">Ubah jumlah</button>}
          {mode !== null && <button type="button" disabled={nonaktif} onClick={() => ubahMode(null)} className="tombol-kedua">Batal</button>}
          <button
            type="submit"
            disabled={nonaktif || (mode !== "tolak" && !lengkap) || (mode === "ubah" && !semuaJumlahValid)}
            className={mode === "tolak"
              ? "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-rose-700 px-4 text-sm font-bold text-white transition-transform hover:-translate-y-0.5 hover:bg-rose-600 active:scale-97 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bahaya disabled:opacity-45"
              : "tombol-utama"}
          >
            {memproses ? "Memproses..." : mode === "tolak" ? "Kirim penolakan" : "Setujui"}
          </button>
        </div>
      </form>
      </section>
    </div>
  );
}
