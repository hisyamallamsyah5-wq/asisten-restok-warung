import Image from "next/image";
import { IkonPeringatan } from "@/components/tampilan/Ikon";

type PropertiStatus = { error: string; cobaLagi: () => void; memuat: string };

export default function StatusData({ error, cobaLagi, memuat }: PropertiStatus) {
  return error ? (
    <div className="kartu border-rose-900/70 bg-bahaya-latar p-4 text-sm text-bahaya">
      <div className="flex items-start gap-4">
        <Image src="/gambar/error.webp" alt="" width={80} height={80} className="hidden rounded-xl sm:block" />
        <IkonPeringatan className="mt-0.5 size-5 shrink-0" />
        <div className="min-w-0">
          <p role="alert" className="font-semibold">{error}</p>
          <button type="button" onClick={cobaLagi} className="tautan-garis mt-1 text-bahaya">
            Coba lagi
          </button>
        </div>
      </div>
    </div>
  ) : (
    <div role="status" className="kartu flex items-center gap-2.5 p-4 text-sm font-medium text-redup">
      <span className="titik-ketik flex items-center gap-1 text-aksen"><span /><span /><span /></span>
      <span>{memuat}</span>
    </div>
  );
}
