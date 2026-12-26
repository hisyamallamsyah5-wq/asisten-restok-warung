"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import PanggungAdmin from "@/components/admin/PanggungAdmin";
import AdeganWarung, { type StatusRobot } from "@/components/asisten/AdeganWarung";
import Muncul from "@/components/tampilan/Muncul";
import ChecklistRencana from "@/components/asisten/ChecklistRencana";
import KartuPersetujuan from "@/components/asisten/KartuPersetujuan";
import KotakPerintah from "@/components/asisten/KotakPerintah";
import RiwayatLangkah from "@/components/asisten/RiwayatLangkah";
import { IkonAsisten, IkonProduk, IkonRiwayat, IkonTambah } from "@/components/tampilan/Ikon";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { usePollingRun } from "@/hooks/usePollingRun";
import { api } from "@/lib/api";
import { objek } from "@/lib/asisten";
import { formatTanggalWIB } from "@/lib/format";
import type { RingkasanRun, StatusRun } from "@/lib/types";

type PesanSesi = {
  urutanSetelah: number;
  teks: string;
};

type SesiRun = {
  id: string;
  putaran: number;
  pesan: string;
  daftarPesan: PesanSesi[];
  aksiSebelumnya: string | null;
  urutanSebelumnya: number | null;
};

const LABEL_RIWAYAT: Record<StatusRun, { teks: string; warna: string }> = {
  berjalan: { teks: "Berjalan", warna: "text-aksen" },
  menunggu_persetujuan: { teks: "Menunggu", warna: "text-aksen" },
  selesai: { teks: "Selesai", warna: "text-sukses" },
  gagal: { teks: "Gagal", warna: "text-bahaya" },
};

export default function AsistenPage() {
  const animasi = useBisaAnimasi();
  const [pesan, aturPesan] = useState("");
  const [run, aturRun] = useState<SesiRun | null>(null);
  const [tampilGrosir, aturTampilGrosir] = useState(true);
  const [bukaDaftarRiwayat, aturBukaDaftarRiwayat] = useState(false);
  const [errorMulai, aturErrorMulai] = useState("");
  const [mengirim, aturMengirim] = useState(false);
  const kunciKirim = useRef(false);
  const catatanPesan = useRef<Map<string, PesanSesi[]>>(new Map());
  const riwayat = useDataAdmin<RingkasanRun[]>("/api/agen/run");

  useEffect(() => {
    if (!bukaDaftarRiwayat) return;
    function padaEscape(event: KeyboardEvent) {
      if (event.key === "Escape") aturBukaDaftarRiwayat(false);
    }
    window.addEventListener("keydown", padaEscape);
    return () => window.removeEventListener("keydown", padaEscape);
  }, [bukaDaftarRiwayat]);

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

  const daftarGiliran = (run?.daftarPesan ?? []).map((entri, indeks, semua) => {
    const batas = semua[indeks + 1]?.urutanSetelah ?? Number.POSITIVE_INFINITY;
    const jawaban = hasilTeks.filter((item) => item.urutan > entri.urutanSetelah && item.urutan <= batas);
    return { ...entri, indeks, jawaban };
  });

  async function jalankan(perintah: string, lanjutan: boolean) {
    const isi = perintah.trim();
    if (!isi || sibuk || kunciKirim.current) return;
    const lanjut = lanjutan && run !== null && status === "selesai" && !pesanGagal;
    const id = lanjut ? run.id : crypto.randomUUID();
    const urutanTerakhir = lanjut ? langkah.at(-1)?.urutan ?? 0 : 0;
    const daftarPesan: PesanSesi[] = lanjut
      ? [...run.daftarPesan, { urutanSetelah: urutanTerakhir, teks: isi }]
      : [{ urutanSetelah: 0, teks: isi }];
    catatanPesan.current.set(id, daftarPesan);
    kunciKirim.current = true;
    aturMengirim(true);
    aturErrorMulai("");
    aturPesan("");
    aturRun({
      id,
      putaran: lanjut ? run.putaran + 1 : 0,
      pesan: isi,
      daftarPesan,
      aksiSebelumnya: null,
      urutanSebelumnya: lanjut ? urutanTerakhir : null,
    });
    try {
      await api("/api/agen/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pesan: isi, run_id: id, lanjutan: lanjut }),
      });
      if (!lanjut) riwayat.muatUlang();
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
    riwayat.muatUlang();
  }

  function percakapanBaru() {
    if (sedangBekerja) return;
    aturRun(null);
    aturErrorMulai("");
    aturPesan("");
    riwayat.muatUlang();
    const kolom = document.getElementById("perintah-asisten");
    if (kolom instanceof HTMLTextAreaElement) kolom.focus();
  }

  function bukaRiwayat(item: RingkasanRun) {
    if (sedangBekerja) return;
    aturErrorMulai("");
    aturBukaDaftarRiwayat(false);
    const daftarPesan = catatanPesan.current.get(item.id) ?? [{ urutanSetelah: 0, teks: item.perintah }];
    aturRun({
      id: item.id,
      putaran: 0,
      pesan: daftarPesan.at(-1)?.teks ?? item.perintah,
      daftarPesan,
      aksiSebelumnya: null,
      urutanSebelumnya: null,
    });
  }

  const labelStatus = pesanGagal || error
    ? "Terjadi kendala"
    : sedangBekerja
      ? "Asisten sedang bekerja..."
      : status === "menunggu_persetujuan"
        ? "Menunggu keputusan pemilik"
        : "Selesai";

  const statusRobot: StatusRobot = pesanGagal || error
    ? "gagal"
    : sedangBekerja
      ? "berjalan"
      : aksiAktif !== null || status === "menunggu_persetujuan"
        ? "menunggu_persetujuan"
        : status === "selesai"
          ? "selesai"
          : "siap";

  function isiPerintah(teks: string) {
    aturPesan(teks);
    const kolom = document.getElementById("perintah-asisten");
    if (kolom instanceof HTMLTextAreaElement) kolom.focus();
  }

  return (
    <main className="flex min-h-[calc(100dvh-7.5rem)] min-w-0 flex-col gap-3 lg:min-h-[calc(100dvh-3.5rem)]">
      <PanggungAdmin
        judul="Asisten"
        deskripsi="Cek stok, bandingkan harga Agen, dan tinjau draf belanja."
        varian="asisten"
        lencana={
          run ? (
            <p
              role="status"
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${pesanGagal || error ? "bg-bahaya-latar text-bahaya" : sedangBekerja ? "bg-aksen-muda text-aksen" : status === "menunggu_persetujuan" ? "bg-aksen text-di-aksen" : "bg-halus text-tinta"}`}
            >
              {sedangBekerja && <span className="titik-ketik flex items-center gap-1"><span /><span /><span /></span>}
              {labelStatus}
            </p>
          ) : undefined
        }
        aksi={
          <>
            <button
              type="button"
              disabled={sedangBekerja}
              onClick={percakapanBaru}
              className="tombol-utama min-h-9 whitespace-nowrap px-3 text-xs sm:text-sm"
            >
              <IkonTambah className="size-4" />
              Percakapan baru
            </button>
            <button
              type="button"
              aria-pressed={tampilGrosir}
              onClick={() => aturTampilGrosir((lama) => !lama)}
              className={`tombol-kedua min-h-9 whitespace-nowrap px-3 text-xs sm:text-sm ${tampilGrosir ? "border-aksen/60 bg-aksen-muda text-aksen" : ""}`}
            >
              <IkonProduk className="size-4 text-aksen" />
              {tampilGrosir ? "Sembunyikan grosir" : "Lihat grosir"}
            </button>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={bukaDaftarRiwayat}
              onClick={() => aturBukaDaftarRiwayat((lama) => !lama)}
              className={`tombol-kedua min-h-9 whitespace-nowrap px-3 text-xs sm:text-sm ${bukaDaftarRiwayat ? "border-aksen/60 bg-aksen-muda text-aksen" : ""}`}
            >
              <IkonRiwayat className="size-4 text-aksen" />
              Riwayat
              {riwayat.data && riwayat.data.length > 0 && (
                <span className="rounded-full bg-halus px-1.5 py-0.5 font-mono text-[10px] font-bold text-tinta">
                  {riwayat.data.length}
                </span>
              )}
            </button>
            {aksiAktif && (
              <a href="#persetujuan-asisten" className="tautan-garis whitespace-nowrap text-sm text-aksen">
                Tinjau draf
              </a>
            )}
          </>
        }
      />

      {/* Area isi penuh selebar konten, dengan ruang aman di bawah supaya kotak perintah tidak menutupi jawaban terakhir */}
      <div className="flex w-full flex-1 flex-col gap-4 pb-6">
        {tampilGrosir && (
          <AdeganWarung
            mode="penuh"
            status={statusRobot}
            langkah={langkah}
            pesanError={pesanGagal || error || undefined}
            pilihPerintah={isiPerintah}
          />
        )}

        {(sedangBekerja || langkah.some((item) => item.jenis === "rencana")) && (
          <ChecklistRencana langkah={langkah} status={sedangBekerja ? "berjalan" : status} />
        )}

        {status === "selesai" && langkah.some((item) => item.jenis === "persetujuan" && objek(item.output)?.disetujui === true) && (
          <Muncul role="status" gaya="skala" className="flex items-center gap-3 rounded-2xl border border-sukses/40 bg-permukaan p-4 text-sm font-bold text-sukses">
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-sukses text-latar">✓</span>
            Persetujuan tersimpan. Asisten selesai menjalankan perintah.
          </Muncul>
        )}

        {run && (
          <div className="space-y-4">
            {daftarGiliran.map((giliran) => (
              <div key={`${run.id}-${giliran.indeks}`} className="space-y-3">
                {/* Gelembung pesan pengguna (kanan) */}
                <div className="flex justify-end">
                  {animasi ? (
                    <motion.div
                      initial={{ opacity: 0, x: 16, y: 6 }}
                      animate={{ opacity: 1, x: 0, y: 0 }}
                      transition={{ duration: 0.25 }}
                      className="max-w-[85%] rounded-2xl rounded-br-sm bg-aksen px-4 py-2.5 text-sm leading-relaxed font-bold text-di-aksen sm:max-w-[75%]"
                    >
                      <p className="wrap-anywhere">{giliran.teks}</p>
                    </motion.div>
                  ) : (
                    <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-aksen px-4 py-2.5 text-sm leading-relaxed font-bold text-di-aksen sm:max-w-[75%]">
                      <p className="wrap-anywhere">{giliran.teks}</p>
                    </div>
                  )}
                </div>

                {/* Balasan Asisten untuk giliran ini (kiri) */}
                {giliran.jawaban.length > 0 && (
                  <div className="flex items-start gap-3">
                    <span aria-hidden="true" className="mt-1 grid size-9 shrink-0 place-items-center rounded-xl border border-garis bg-halus text-aksen">
                      <IkonAsisten className="size-4.5" />
                    </span>
                    <section className="kartu min-w-0 flex-1 rounded-tl-sm p-4 text-tinta sm:p-5">
                      <h2 className="text-xs font-bold tracking-wide text-aksen uppercase">
                        Jawaban Asisten
                      </h2>
                      {giliran.jawaban.map((item) => (
                        <p key={item.urutan} className="mt-2 text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere text-tinta">
                          {item.teks}
                        </p>
                      ))}
                    </section>
                  </div>
                )}
              </div>
            ))}

            {/* Status error, kartu persetujuan aktif, dan riwayat langkah */}
            <div className="flex items-start gap-3">
              <span aria-hidden="true" className="mt-1 grid size-9 shrink-0 place-items-center rounded-xl border border-garis bg-halus text-aksen">
                <IkonAsisten className="size-4.5" />
              </span>
              <div className="min-w-0 flex-1 space-y-3.5">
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

      {/* Kotak perintah ringkas sticky di bawah layar (di atas nav-bawah pada HP) */}
      <div className="sticky bottom-[4.75rem] z-20 -mx-1 bg-gradient-to-t from-latar via-latar/95 to-transparent px-1 pt-2 pb-1 lg:bottom-3">
        <KotakPerintah
          pesan={pesan}
          aturPesan={aturPesan}
          kirim={jalankan}
          sibuk={sibuk}
          bisaLanjut={status === "selesai" && !pesanGagal}
        />
      </div>

      {/* Panel laci Riwayat percakapan (muncul saat tombol Riwayat ditekan) */}
      {bukaDaftarRiwayat && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Tutup daftar riwayat"
            onClick={() => aturBukaDaftarRiwayat(false)}
            className="flex-1 bg-black/60"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="judul-riwayat-chat"
            className="flex h-dvh w-full max-w-sm flex-col border-l border-garis bg-permukaan p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-garis pb-3">
              <div className="flex items-center gap-2">
                <IkonRiwayat className="size-4 text-aksen" />
                <h2 id="judul-riwayat-chat" className="font-judul text-base font-bold text-tinta">
                  Riwayat percakapan
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={sedangBekerja}
                  onClick={() => {
                    aturBukaDaftarRiwayat(false);
                    percakapanBaru();
                  }}
                  className="text-xs font-bold text-aksen hover:underline disabled:opacity-45"
                >
                  + Baru
                </button>
                <button
                  type="button"
                  onClick={() => aturBukaDaftarRiwayat(false)}
                  className="tombol-kedua min-h-8 px-2.5 text-xs"
                >
                  Tutup
                </button>
              </div>
            </div>

            <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
              {!riwayat.data ? (
                <p className="text-xs text-redup">
                  {riwayat.error ? "Gagal memuat riwayat." : "Memuat riwayat percakapan…"}
                </p>
              ) : riwayat.data.length === 0 ? (
                <p className="rounded-xl border border-dashed border-garis bg-latar p-3 text-xs text-redup">
                  Belum ada riwayat percakapan. Mulai kirim perintah di kotak chat.
                </p>
              ) : (
                <ul className="space-y-2">
                  {riwayat.data.map((item) => {
                    const aktif = run?.id === item.id;
                    const info = LABEL_RIWAYAT[item.status];
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          disabled={sedangBekerja}
                          aria-current={aktif ? "true" : undefined}
                          onClick={() => bukaRiwayat(item)}
                          className={`w-full cursor-pointer rounded-xl border p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-aksen disabled:cursor-default disabled:opacity-50 ${
                            aktif
                              ? "border-aksen/60 bg-aksen-muda"
                              : "border-garis bg-latar hover:border-zinc-500 hover:bg-halus"
                          }`}
                        >
                          <p className="line-clamp-2 text-xs font-bold text-tinta wrap-anywhere">
                            {item.perintah}
                          </p>
                          <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-redup">
                            <time dateTime={item.dibuat_pada} className="tabular-nums">
                              {formatTanggalWIB(item.dibuat_pada)}
                            </time>
                            <span className={`font-bold ${info.warna}`}>{info.teks}</span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
