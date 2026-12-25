import type { ReactNode } from "react";
import Link from "next/link";
import EmblemWarung from "@/components/EmblemWarung";

function IlustrasiAuth() {
  return (
    <svg
      viewBox="0 0 360 120"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="w-full max-w-[340px] text-krem/75"
    >
      {/* Garis jalan */}
      <path d="M4 106h352" className="text-krem/35" stroke="currentColor" />
      <path d="M16 113h328" strokeDasharray="14 14" className="text-krem/30" stroke="currentColor" />

      {/* Warung garis minimalis */}
      <path d="M210 46 226 24h92l16 22Z" />
      <path d="M220 46v60h104V46" />
      <rect x="232" y="74" width="44" height="32" rx="2" />
      <path d="M232 88h44" />
      <rect x="286" y="56" width="28" height="50" rx="2" />
      <path d="M286 72h28M286 88h28" />
      <rect x="291" y="60" width="8" height="9" rx="1" />
      <rect x="302" y="60" width="8" height="9" rx="1" />
      <rect x="291" y="76" width="8" height="9" rx="1" />
      <rect x="302" y="76" width="8" height="9" rx="1" />

      {/* Pikap muatan kuning solid (satu-satunya aksen solid) */}
      <rect x="30" y="68" width="22" height="14" rx="5" fill="#facc15" stroke="#0a0a0c" strokeWidth={1.4} />
      <rect x="55" y="63" width="18" height="19" rx="1.5" fill="#facc15" stroke="#0a0a0c" strokeWidth={1.4} />
      <rect x="76" y="70" width="20" height="12" rx="4" fill="#facc15" stroke="#0a0a0c" strokeWidth={1.4} />
      <path d="M24 98V82h76v16M100 98V74l13-10h22l13 16v18" />
      <path d="M116 69h15l9 11h-24Z" />
      <path d="M20 98h132" />
      <circle cx="52" cy="100" r="8" fill="#12100a" />
      <circle cx="52" cy="100" r="2.5" />
      <circle cx="126" cy="100" r="8" fill="#12100a" />
      <circle cx="126" cy="100" r="2.5" />
    </svg>
  );
}

export default function PengenalWarung({
  judul,
  deskripsi,
  children,
}: {
  judul: string;
  deskripsi: string;
  children: ReactNode;
}) {
  return (
    <aside className="latar-iso relative flex flex-col justify-between gap-7 overflow-hidden border-b border-garis bg-[#12100a] p-6 text-tinta sm:p-8 md:border-r md:border-b-0 md:p-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-aksen/10 blur-3xl"
      />

      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <EmblemWarung />
          <div>
            <span className="block font-judul text-base font-extrabold tracking-tight sm:text-lg">
              Asisten Restok Warung
            </span>
            <span className="block text-[11px] font-medium text-redup">
              Kasir &amp; belanja stok warung
            </span>
          </div>
        </div>
        <Link
          href="/"
          className="inline-flex min-h-9 items-center rounded-full border border-garis bg-latar/80 px-3 text-xs font-bold text-redup transition-colors hover:border-aksen/60 hover:text-tinta"
        >
          Beranda
        </Link>
      </div>

      <div className="relative z-10 space-y-5">
        <div className="space-y-3">
          <p className="max-w-md font-judul text-3xl leading-[1.06] font-extrabold tracking-[-0.02em] text-tinta sm:text-4xl">
            {judul}
          </p>
          <p className="max-w-sm text-sm leading-relaxed text-redup">
            {deskripsi}
          </p>
        </div>

        <IlustrasiAuth />

        {/* Ringkasan alur nyata warung */}
        <ol className="space-y-2.5 rounded-2xl border border-garis/90 bg-latar/85 p-4 text-xs backdrop-blur-xs">
          {[
            ["01", "Kasir potong stok otomatis", "Real-time"],
            ["02", "Asisten bandingkan harga + ongkir Agen", "Transparan"],
            ["03", "Pesanan terkirim hanya setelah Anda setujui", "Aman"],
          ].map(([nomor, teks, label]) => (
            <li key={nomor} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2.5 text-tinta">
                <span className="font-mono text-[11px] font-extrabold text-aksen">{nomor}</span>
                <span>{teks}</span>
              </span>
              <span className="shrink-0 font-mono text-[11px] font-semibold text-redup">{label}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="relative z-10 flex flex-wrap gap-x-5 gap-y-2 border-t border-garis pt-4 text-sm font-semibold text-aksen [&_a]:text-aksen">
        {children}
      </div>
    </aside>
  );
}
