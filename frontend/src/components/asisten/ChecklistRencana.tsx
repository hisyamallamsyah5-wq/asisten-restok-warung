import Muncul from "@/components/tampilan/Muncul";
import { IkonCentang } from "@/components/tampilan/Ikon";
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
    <section aria-labelledby="judul-rencana" className="kartu min-w-0 p-4 sm:p-5">
      <h2 id="judul-rencana" className="font-judul text-base font-bold text-tinta">Checklist rencana</h2>
      {daftar.length > 0 ? (
        <Muncul as="ol" daftar className="mt-4 space-y-3">
          {daftar.map(({ judul, tool }, urutan) => {
            const tuntas = tool !== null && selesai.has(tool);
            const aktif = urutan === berikutnya && (status === "berjalan" || status === "menunggu_persetujuan");
            return (
              <Muncul as="li" anak tunda={Math.min(urutan * 0.03, 0.12)} layout="position"
                key={urutan}
                className={`flex items-start gap-2.5 rounded-xl border p-2.5 transition-colors ${aktif ? "border-aksen/45 bg-aksen-muda" : tuntas ? "border-garis bg-halus" : "border-garis bg-latar"}`}
              >
                <span
                  aria-hidden="true"
                  className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-extrabold ${tuntas ? "bg-sukses text-latar" : aktif ? "bg-tinta text-latar" : "bg-permukaan text-redup ring-1 ring-garis"}`}
                >
                  {tuntas ? <IkonCentang className="size-3.5" /> : aktif ? "✱" : urutan + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-tinta wrap-anywhere">{judul}</p>
                  <p className="mt-0.5 text-xs text-redup">
                    {tuntas ? "Selesai" : aktif && status === "berjalan" ? "Berjalan" : aktif ? "Menunggu persetujuan" : "Belum dimulai"}
                  </p>
                </div>
              </Muncul>
            );
          })}
        </Muncul>
      ) : (
        <p className="mt-2.5 rounded-xl border border-dashed border-garis bg-latar p-3.5 text-xs leading-relaxed text-redup">
          {rencana?.teks ?? "Checklist muncul saat Asisten menyusun rencana."}
        </p>
      )}
    </section>
  );
}
