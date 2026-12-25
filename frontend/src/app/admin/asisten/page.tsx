"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import PanggungAdmin from "@/components/admin/PanggungAdmin";
import PikapKerja from "@/components/asisten/PikapKerja";
import RakStok from "@/components/asisten/RakStok";
import Muncul from "@/components/tampilan/Muncul";
import ChecklistRencana from "@/components/asisten/ChecklistRencana";
import KartuPersetujuan from "@/components/asisten/KartuPersetujuan";
import KotakPerintah from "@/components/asisten/KotakPerintah";
import RiwayatLangkah from "@/components/asisten/RiwayatLangkah";
import { IkonAsisten } from "@/components/tampilan/Ikon";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";
import { usePollingRun } from "@/hooks/usePollingRun";
import { api } from "@/lib/api";
import { objek, perintahBelanja, perintahHarga, perintahStok } from "@/lib/asisten";

type SesiRun = {
  id: string;
  putaran: number;
  pesan: string;
  aksiSebelumnya: string | null;
  urutanSebelumnya: number | null;
};

export default function AsistenPage() {
  const animasi = useBisaAnimasi();
  const [pesan, aturPesan] = useState("");
  const [run, aturRun] = useState<SesiRun | null>(null);
  const [errorMulai, aturErrorMulai] = useState("");
  const [mengirim, aturMengirim] = useState(false);
  const kunciKirim = useRef(false);
  const { status, langkah, aksi, error, menungguStatus } = usePollingRun(
    run?.id ?? null, run?.putaran, run?.aksiSebelumnya, run?.urutanSebelumnya, !errorMulai,
  );
  const sedangBekerja = mengirim || (!error && !errorMulai && (menungguStatus || status === "berjalan"));
  const aksiAktif = !errorMulai && status === "menunggu_persetujuan" && aksi?.status === "menunggu" && aksi.id !== run?.aksiSebelumnya ? aksi : null;
  const sibuk = sedangBekerja || aksiAktif !== null;
  const hasilTeks = langkah.filter((item) => item.jenis === "jawaban" && item.teks);
  const gagal = langkah.findLast((item) => item.jenis === "error");
  const errorLangkah = objek(gagal?.output)?.error;
  const pesanGagal = errorMulai || (status === "gagal" ? gagal?.teks ?? (typeof errorLangkah === "string" ? errorLangkah : "Asisten gagal menyelesaikan perintah.") : "");

  async function jalankan(perintah: string, lanjutan: boolean) {
    const isi = perintah.trim();
    if (!isi || sibuk || kunciKirim.current) return;
    const lanjut = lanjutan && run !== null;
    const id = lanjut ? run.id : crypto.randomUUID();
    kunciKirim.current = true;
    aturMengirim(true);
    aturErrorMulai("");
    aturPesan("");
    aturRun({
      id,
      putaran: lanjut ? run.putaran + 1 : 0,
      pesan: isi,
      aksiSebelumnya: null,
      urutanSebelumnya: lanjut ? langkah.at(-1)?.urutan ?? 0 : null,
    });
    try {
      await api("/api/agen/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pesan: isi, run_id: id, lanjutan: lanjut }),
      });
    } catch (gagal) {
      aturErrorMulai(gagal instanceof Error ? gagal.message : "Asisten gagal memulai perintah.");
    } finally {
      aturMengirim(false);
      kunciKirim.current = false;
    }
  }

  function bacaUlang(aksiId: string | null) {
    aturRun((sekarang) => sekarang ? {
      ...sekarang,
      putaran: sekarang.putaran + 1,
      aksiSebelumnya: aksiId ?? sekarang.aksiSebelumnya,
    } : null);
  }

  const labelStatus = pesanGagal || error
    ? "Terjadi kendala"
    : sedangBekerja
      ? "Asisten sedang bekerja..."
      : status === "menunggu_persetujuan"
        ? "Menunggu keputusan pemilik"
        : "Selesai";

  function isiPerintah(teks: string) {
    aturPesan(teks);
    const kolom = document.getElementById("perintah-asisten");
    if (kolom instanceof HTMLTextAreaElement) kolom.focus();
  }

  return (
    <main className="flex min-h-[calc(100dvh-7.5rem)] min-w-0 flex-col gap-4 lg:min-h-[calc(100dvh-4.5rem)]">
      <PanggungAdmin
        judul="Asisten"
        deskripsi="Ngobrol dengan Asisten untuk cek stok, bandingkan harga Agen, dan tinjau draf belanja."
        varian="asisten"
        aksi={
          run ? (
            <>
              <p
                role="status"
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${pesanGagal || error ? "bg-bahaya-latar text-bahaya" : sedangBekerja ? "bg-aksen-muda text-aksen" : status === "menunggu_persetujuan" ? "bg-aksen text-di-aksen" : "bg-halus text-tinta"}`}
              >
                {sedangBekerja && <span className="titik-ketik flex items-center gap-1"><span /><span /><span /></span>}
                {labelStatus}
              </p>
              {aksiAktif && (
                <a href="#persetujuan-asisten" className="tautan-garis text-sm text-aksen">
                  Tinjau draf
                </a>
              )}
            </>
          ) : undefined
        }
      />

      <div className="grid flex-1 items-stretch gap-5 xl:grid-cols-[minmax(0,1fr)_18.5rem]">
        <div className="flex min-h-[calc(100dvh-14rem)] min-w-0 flex-col justify-between gap-4 lg:min-h-[calc(100dvh-11.5rem)]">
          <div className="flex-1 space-y-4">
            {status === "selesai" && langkah.some((item) => item.jenis === "persetujuan" && objek(item.output)?.disetujui === true) && (
              <Muncul role="status" gaya="skala" className="flex items-center gap-3 rounded-2xl border border-sukses/40 bg-permukaan p-4 text-sm font-bold text-sukses">
                <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-sukses text-latar">✓</span>
                Persetujuan tersimpan. Asisten selesai menjalankan perintah.
              </Muncul>
            )}

            {!run ? (
              <section className="kartu flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
                <div className="min-w-0 flex-1 space-y-4">
                  <div className="grid size-11 place-items-center rounded-xl bg-aksen-muda text-aksen">
                    <IkonAsisten className="size-6" />
                  </div>
                  <div className="max-w-lg">
                    <h2 className="font-judul text-xl font-bold text-tinta">Mau dibantu apa hari ini?</h2>
                    <p className="mt-1 text-sm leading-relaxed text-redup">
                      Tulis perintah di bawah, ketuk barang di rak 3D, atau pilih topik cepat. Setiap pesanan ke Agen dan perubahan harga tetap menunggu persetujuan Anda.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={sibuk}
                      onClick={() => jalankan(perintahStok, false)}
                      className="tombol-kedua text-xs sm:text-sm"
                    >
                      {perintahStok}
                    </button>
                    <button
                      type="button"
                      disabled={sibuk}
                      onClick={() => isiPerintah(perintahBelanja)}
                      className="tombol-kedua text-xs sm:text-sm"
                    >
                      Siapkan belanja stok minggu ini
                    </button>
                    {process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && (
                      <button
                        type="button"
                        disabled={sibuk}
                        onClick={() => isiPerintah(perintahHarga)}
                        className="tombol-kedua text-xs sm:text-sm"
                      >
                        Tinjau harga jual
                      </button>
                    )}
                  </div>
                </div>
                <RakStok pilihPerintah={isiPerintah} />
              </section>
            ) : (
              <div className="space-y-4">
                {/* Gelembung pesan pengguna (kanan) */}
                <div className="flex justify-end">
                  {animasi ? (
                    <motion.div
                      key={`${run.id}-${run.putaran}`}
                      initial={{ opacity: 0, x: 16, y: 6 }}
                      animate={{ opacity: 1, x: 0, y: 0 }}
                      transition={{ duration: 0.25 }}
                      className="max-w-[85%] rounded-2xl rounded-br-sm bg-aksen px-4 py-3 text-sm leading-relaxed font-bold text-di-aksen sm:max-w-[75%]"
                    >
                      <p className="wrap-anywhere">{run.pesan}</p>
                    </motion.div>
                  ) : (
                    <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-aksen px-4 py-3 text-sm leading-relaxed font-bold text-di-aksen sm:max-w-[75%]">
                      <p className="wrap-anywhere">{run.pesan}</p>
                    </div>
                  )}
                </div>

                {/* Giliran balasan Asisten (kiri) */}
                <div className="flex items-start gap-3">
                  <span aria-hidden="true" className="mt-1 grid size-9 shrink-0 place-items-center rounded-xl border border-garis bg-halus text-aksen">
                    <IkonAsisten className="size-4.5" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-3.5">
                    {sedangBekerja && <PikapKerja />}

                    {(pesanGagal || error) && (
                      <div className="kartu border-rose-900/70 bg-bahaya-latar p-4 text-sm text-bahaya">
                        <p role="alert" className="font-semibold">{pesanGagal || error}</p>
                        <button
                          type="button"
                          onClick={() => pesanGagal && run ? jalankan(run.pesan, false) : bacaUlang(null)}
                          className="tautan-garis mt-1 text-bahaya"
                        >
                          {pesanGagal ? "Coba lagi" : "Muat ulang status"}
                        </button>
                      </div>
                    )}

                    {hasilTeks.length > 0 && (
                      <section aria-labelledby="judul-jawaban" className="kartu min-w-0 rounded-tl-sm p-4 text-tinta sm:p-5">
                        <h2 id="judul-jawaban" className="text-xs font-bold tracking-wide text-aksen uppercase">
                          Jawaban Asisten
                        </h2>
                        {hasilTeks.map((item) => (
                          <p key={item.urutan} className="mt-2 text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere text-tinta">
                            {item.teks}
                          </p>
                        ))}
                      </section>
                    )}

                    {aksiAktif && (
                      animasi ? (
                        <motion.div
                          key={aksiAktif.id}
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                        >
                          <KartuPersetujuan aksi={aksiAktif} lanjutkan={() => bacaUlang(aksiAktif.id)} />
                        </motion.div>
                      ) : (
                        <KartuPersetujuan key={aksiAktif.id} aksi={aksiAktif} lanjutkan={() => bacaUlang(aksiAktif.id)} />
                      )
                    )}

                    <div className="kartu p-4">
                      <RiwayatLangkah langkah={langkah} />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Kotak ketik menempel di bawah seperti chat AI */}
          <div className="sticky bottom-[4.75rem] z-20 -mx-1 bg-gradient-to-t from-latar via-latar/95 to-transparent px-1 pt-3 pb-1 lg:bottom-4">
            <KotakPerintah
              pesan={pesan}
              aturPesan={aturPesan}
              kirim={jalankan}
              sibuk={sibuk}
              bisaLanjut={status === "selesai" && !pesanGagal}
            />
          </div>
        </div>

        <aside className="min-w-0 self-start xl:sticky xl:top-6">
          <ChecklistRencana langkah={langkah} status={sedangBekerja ? "berjalan" : status} />
        </aside>
      </div>


    </main>
  );
}
