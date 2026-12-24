"use client";

import { useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import ChecklistRencana from "@/components/asisten/ChecklistRencana";
import KartuPersetujuan from "@/components/asisten/KartuPersetujuan";
import KotakPerintah from "@/components/asisten/KotakPerintah";
import PanggungAdmin from "@/components/admin/PanggungAdmin";
import RiwayatLangkah from "@/components/asisten/RiwayatLangkah";
import { usePollingRun } from "@/hooks/usePollingRun";
import { api } from "@/lib/api";
import { objek } from "@/lib/asisten";

type SesiRun = {
  id: string;
  putaran: number;
  pesan: string;
  aksiSebelumnya: string | null;
  urutanSebelumnya: number | null;
};

export default function AsistenPage() {
  const kurangiGerak = useReducedMotion();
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

  return (
    <main className="min-w-0 space-y-4 sm:space-y-5">
      <PanggungAdmin
        judul="Asisten"
        deskripsi="Cek stok warung, bandingkan harga Agen, dan tinjau draf belanja sebelum menyetujui pesanan."
      />
      <KotakPerintah pesan={pesan} aturPesan={aturPesan} kirim={jalankan} sibuk={sibuk} bisaLanjut={status === "selesai" && !pesanGagal} />

      {run && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-white px-3 py-2.5 text-sm text-blue-950">
          <p className="min-w-0 font-semibold wrap-anywhere">{run.pesan}</p>
          <div className="flex flex-wrap items-center gap-2">
            <p role="status" className="rounded-lg bg-blue-50 px-2.5 py-1 font-semibold">
              {pesanGagal || error ? "Terjadi kendala" : sedangBekerja ? "Agen sedang bekerja..." : status === "menunggu_persetujuan" ? "Menunggu keputusan pemilik" : "Selesai"}
            </p>
            {aksiAktif && <a href="#persetujuan-asisten" className="inline-flex min-h-11 items-center rounded-lg px-2 font-bold text-blue-900 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">Tinjau draf</a>}
          </div>
        </div>
      )}
      {(pesanGagal || error) && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-950">
          <p role="alert">{pesanGagal || error}</p>
          <button type="button" onClick={() => pesanGagal && run ? jalankan(run.pesan, false) : bacaUlang(null)}
            className="mt-1 min-h-11 cursor-pointer rounded-lg px-2 font-bold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700">
            {pesanGagal ? "Coba lagi" : "Muat ulang status"}
          </button>
        </div>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(14rem,30%)_minmax(0,1fr)]">
        <ChecklistRencana langkah={langkah} status={sedangBekerja ? "berjalan" : status} />
        <div className="min-w-0 space-y-4">
          <RiwayatLangkah langkah={langkah} />
          {hasilTeks.length > 0 && (
            <section aria-labelledby="judul-jawaban" className="min-w-0 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-blue-950 sm:p-5">
              <h2 id="judul-jawaban" className="font-judul text-xl font-bold">Jawaban Asisten</h2>
              {hasilTeks.map((item) => <p key={item.urutan} className="mt-2 text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere">{item.teks}</p>)}
            </section>
          )}
          {aksiAktif && (
            <motion.div
              key={aksiAktif.id}
              initial={kurangiGerak ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              <KartuPersetujuan aksi={aksiAktif} lanjutkan={() => bacaUlang(aksiAktif.id)} />
            </motion.div>
          )}
        </div>
      </div>
    </main>
  );
}
