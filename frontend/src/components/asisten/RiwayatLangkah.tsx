import Muncul from "@/components/tampilan/Muncul";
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
    <section aria-labelledby="judul-riwayat-asisten" className="min-w-0">
      <div className="flex items-center justify-between gap-2">
        <h2 id="judul-riwayat-asisten" className="text-xs font-bold tracking-wide text-redup uppercase">
          Riwayat langkah
        </h2>
        {riwayat.length > 0 && (
          <span className="rounded-full bg-halus px-2 py-0.5 text-xs font-semibold text-redup tabular-nums">
            {riwayat.length} langkah
          </span>
        )}
      </div>
      {riwayat.length === 0 ? (
        <p className="mt-2 text-xs text-redup">Belum ada langkah yang dijalankan.</p>
      ) : (
        <Muncul as="ol" daftar className="timeline-asisten mt-4 space-y-3">
          {riwayat.map(({ urutan, tool, jenis, input, output, teks, dibuat_pada }) => (
            <Muncul as="li" anak key={urutan} className="relative pl-5">
              <details className="rounded-xl border border-garis bg-latar transition-colors open:bg-halus/50">
                <summary className="min-h-11 cursor-pointer rounded-xl px-3.5 py-2.5 text-sm text-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen">
                  <strong className="ml-1 inline-block rounded-md bg-halus px-2 py-0.5 font-mono text-xs font-semibold text-aksen wrap-anywhere">
                    {tool ?? (jenis === "persetujuan" ? "Persetujuan" : "Langkah agen")}
                  </strong>
                  {teks && <span className="ml-2 text-redup wrap-anywhere">{teks}</span>}
                </summary>
                <dl className="space-y-2 border-t border-garis px-3.5 py-3 text-xs text-tinta">
                  <div><dt className="font-bold text-redup">Input</dt><dd className="mt-0.5 whitespace-pre-wrap wrap-anywhere">{ringkasan(input)}</dd></div>
                  <div><dt className="font-bold text-redup">Hasil</dt><dd className="mt-0.5 whitespace-pre-wrap wrap-anywhere">{ringkasan(output)}</dd></div>
                  <div><dt className="font-bold text-redup">Waktu</dt><dd className="mt-0.5 tabular-nums"><time dateTime={dibuat_pada}>{formatTanggalWIB(dibuat_pada)}</time></dd></div>
                </dl>
              </details>
            </Muncul>
          ))}
        </Muncul>
      )}
    </section>
  );
}
