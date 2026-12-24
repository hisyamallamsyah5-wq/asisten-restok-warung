import Image from "next/image";
import type { ReactNode } from "react";

export default function KeadaanKosong({ judul, children }: { judul: string; children?: ReactNode }) {
  return <div className="kartu flex flex-col items-center p-6 text-center sm:p-8">
    <Image src="/gambar/kosong.webp" alt="" width={160} height={160} className="mb-4 rounded-2xl" />
    <p role="status" className="font-judul text-lg font-bold text-tinta">{judul}</p>
    {children && <div className="mt-2 max-w-sm text-sm leading-relaxed text-redup">{children}</div>}
  </div>;
}
