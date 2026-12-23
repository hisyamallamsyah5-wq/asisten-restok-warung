import { objek } from "@/lib/asisten";
import { formatTanggalWIB } from "@/lib/format";
import type { LangkahAgen } from "@/lib/types";

function ringkasan(nilai: unknown): string {
  if (nilai === null || nilai === undefined) return "—";
  const isi = objek(nilai);
  if (typeof isi?.ringkasan === "string") return isi.ringkasan;
  if (typeof isi?.error === "string") return isi.error;
  if (typeof nilai === "string") return nilai;
  return JSON.stringify(nilai);
}

export default function RiwayatLangkah({ langkah }: { langkah: LangkahAgen[] }) {
  const riwayat = langkah.filter((item) => item.jenis === "tool" || item.jenis === "persetujuan");
  return (
    <section aria-labelledby="judul-riwayat-asisten" className="min-w-0 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <h2 id="judul-riwayat-asisten" className="font-judul text-xl font-bold text-blue-950">Riwayat langkah</h2>
      {riwayat.length === 0 ? <p className="mt-2 text-sm text-slate-700">Belum ada langkah yang dijalankan.</p> : (
        <ol className="mt-3 space-y-2">
          {riwayat.map(({ urutan, tool, jenis, input, output, teks, dibuat_pada }) => (
            <li key={urutan}>
              <details className="rounded-xl border border-blue-100 bg-blue-50/70">
                <summary className="min-h-11 cursor-pointer rounded-xl px-3 py-2.5 text-sm text-blue-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
                  <strong className="ml-1 wrap-anywhere">{tool ?? (jenis === "persetujuan" ? "Persetujuan" : "Langkah agen")}</strong>
                  {teks && <span className="ml-2 text-slate-700 wrap-anywhere">{teks}</span>}
                </summary>
                <dl className="space-y-2 border-t border-blue-100 px-3 py-3 text-sm text-slate-800">
                  <div><dt className="font-bold">Input</dt><dd className="whitespace-pre-wrap wrap-anywhere">{ringkasan(input)}</dd></div>
                  <div><dt className="font-bold">Hasil</dt><dd className="whitespace-pre-wrap wrap-anywhere">{ringkasan(output)}</dd></div>
                  <div><dt className="font-bold">Waktu</dt><dd><time dateTime={dibuat_pada}>{formatTanggalWIB(dibuat_pada)}</time></dd></div>
                </dl>
              </details>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
