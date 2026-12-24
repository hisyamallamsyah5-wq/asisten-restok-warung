import { objek } from "@/lib/asisten";
import type { LangkahAgen, StatusRun } from "@/lib/types";

export default function ChecklistRencana({ langkah, status }: { langkah: LangkahAgen[]; status: StatusRun | null }) {
  const rencana = langkah.findLast((item) => item.jenis === "rencana");
  const isi = objek(rencana?.input)?.langkah ?? objek(rencana?.output)?.langkah;
  const daftar = Array.isArray(isi) ? isi.flatMap<{ judul: string; tool: string | null }>((item: unknown) => {
    const entri = objek(item);
    if (entri && typeof entri.judul === "string" && typeof entri.tool === "string") {
      return [{ judul: entri.judul, tool: entri.tool }];
    }
    return typeof item === "string" ? [{ judul: item, tool: null }] : [];
  }) : [];
  const setelahRencana = langkah.filter((item) => rencana && item.urutan > rencana.urutan);
  const selesai = new Set(setelahRencana.filter((item) => (
    (item.jenis === "tool" && item.output !== null && objek(item.output)?.ok !== false) ||
    (item.jenis === "persetujuan" && (objek(item.output)?.disetujui === true || status === "selesai"))
  )).map((item) => item.tool));
  const berikutnya = daftar.findIndex(({ tool }) => !tool || !selesai.has(tool));

  return (
    <section aria-labelledby="judul-rencana" className="min-w-0 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <h2 id="judul-rencana" className="font-judul text-lg font-bold text-blue-950">Checklist rencana</h2>
      {daftar.length > 0 ? (
        <ol className="mt-3 space-y-2">
          {daftar.map(({ judul, tool }, urutan) => {
            const tuntas = tool !== null && selesai.has(tool);
            const aktif = urutan === berikutnya && (status === "berjalan" || status === "menunggu_persetujuan");
            return (
              <li key={urutan} className={`flex items-start gap-2.5 rounded-xl p-2.5 ${aktif ? "bg-amber-50" : "bg-blue-50"}`}>
                <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-sm font-bold text-blue-900">{tuntas ? "✓" : aktif ? "✱" : urutan + 1}</span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-blue-950 wrap-anywhere">{judul}</p>
                  <p className="mt-0.5 text-xs text-slate-700">{tuntas ? "Selesai" : aktif && status === "berjalan" ? "Berjalan" : aktif ? "Menunggu persetujuan" : "Belum dimulai"}</p>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-2 text-sm text-slate-700">{rencana?.teks ?? "Checklist muncul saat Asisten menyusun rencana."}</p>
      )}
    </section>
  );
}
