import type { ReactNode } from "react";
import { IkonProduk } from "@/components/tampilan/Ikon";

export default function KeadaanKosong({ judul, children }: { judul: string; children?: ReactNode }) {
  return (
    <div className="kartu flex flex-col items-center p-8 text-center sm:p-10">
      <div aria-hidden="true" className="mb-4 grid size-14 place-items-center rounded-2xl border border-garis bg-halus text-aksen">
        <IkonProduk className="size-7" />
      </div>
      <p role="status" className="font-judul text-lg font-extrabold text-tinta">{judul}</p>
      {children && <div className="mt-1.5 max-w-sm text-sm leading-relaxed text-redup">{children}</div>}
    </div>
  );
}
