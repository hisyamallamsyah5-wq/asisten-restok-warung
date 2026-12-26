import type { ReactNode } from "react";
import Link from "next/link";
import EmblemWarung from "@/components/EmblemWarung";

function BarisBangunan({ offsetX }: { offsetX: number }) {
  return (
    <g transform={`translate(${offsetX}, 0)`}>
      {/* 1. Warung sembako */}
      <g>
        <path d="M22 46 38 24h92l16 22Z" />
        <path d="M32 46v60h104V46" />
        <rect x="44" y="74" width="44" height="32" rx="2" />
        <path d="M44 88h44" />
        <rect x="98" y="56" width="28" height="50" rx="2" />
        <path d="M98 72h28M98 88h28" />
        <rect x="103" y="60" width="8" height="9" rx="1" />
        <rect x="114" y="60" width="8" height="9" rx="1" />
        <rect x="103" y="76" width="8" height="9" rx="1" />
        <rect x="114" y="76" width="8" height="9" rx="1" />
      </g>

      {/* Pohon tipis pemisah */}
      <path d="M174 106V72M174 74c-9-7-14-5-16-2M174 74c9-7 14-5 16-2M174 70c-6-10-1-15 0-16" className="text-krem/35" stroke="currentColor" />

      {/* 2. Gudang Agen (pintu gulung + tumpukan dus) */}
      <g>
        <path d="M206 36h118v70H206Z" />
        <path d="M200 36 216 20h98l16 16Z" />
        <rect x="220" y="56" width="54" height="50" rx="1.5" />
        <path d="M220 66h54M220 76h54M220 86h54M220 96h54" className="text-krem/45" stroke="currentColor" />
        <rect x="284" y="84" width="26" height="22" rx="1.5" />
        <rect x="288" y="68" width="18" height="16" rx="1.5" />
      </g>

      {/* Tiang listrik pemisah */}
      <path d="M356 106V36M348 44h16" className="text-krem/35" stroke="currentColor" />

      {/* 3. Rumah warga + teras */}
      <g>
        <path d="M388 52 436 22l48 30Z" />
        <path d="M398 52v54h76V52" />
        <rect x="412" y="72" width="18" height="34" rx="1.5" />
        <rect x="440" y="68" width="22" height="18" rx="1.5" />
        <path d="M451 68v18M440 77h22" />
      </g>
    </g>
  );
}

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
      className="w-full max-w-[340px] overflow-hidden text-krem/75"
    >
      {/* Deretan bangunan berganti-ganti (loop mulus 520px, CSS transform saja) */}
      <g className="auth-latar-geser text-krem/60">
        <BarisBangunan offsetX={0} />
        <BarisBangunan offsetX={520} />
      </g>

      {/* Garis jalan + marka berjalan terus */}
      <path d="M0 106h360" className="text-krem/40" stroke="currentColor" />
      <g className="auth-marka-geser text-krem/35">
        <path d="M0 113h720" strokeDasharray="14 14" stroke="currentColor" />
      </g>

      {/* Pikap muatan kuning solid melaju terus (diam di tempat, latar & roda bergerak) */}
      <g transform="translate(22, 0)">
        <g className="auth-pikap-goyang">
          <rect x="30" y="68" width="22" height="14" rx="5" fill="#facc15" stroke="#0a0a0c" strokeWidth={1.4} />
          <rect x="55" y="63" width="18" height="19" rx="1.5" fill="#facc15" stroke="#0a0a0c" strokeWidth={1.4} />
          <rect x="76" y="70" width="20" height="12" rx="4" fill="#facc15" stroke="#0a0a0c" strokeWidth={1.4} />
          <path d="M24 98V82h76v16M100 98V74l13-10h22l13 16v18" fill="#12100a" />
          <path d="M116 69h15l9 11h-24Z" fill="#1d1d21" />
          <path d="M20 98h132" />
        </g>
        <g className="auth-pikap-roda" style={{ transformOrigin: "52px 100px" }}>
          <circle cx="52" cy="100" r="8" fill="#12100a" />
          <path d="M52 94v12M46 100h12" strokeWidth={1.2} />
          <circle cx="52" cy="100" r="2.5" fill="#facc15" stroke="none" />
        </g>
        <g className="auth-pikap-roda" style={{ transformOrigin: "126px 100px" }}>
          <circle cx="126" cy="100" r="8" fill="#12100a" />
          <path d="M126 94v12M120 100h12" strokeWidth={1.2} />
          <circle cx="126" cy="100" r="2.5" fill="#facc15" stroke="none" />
        </g>
      </g>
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
    <aside className="latar-iso relative flex flex-col justify-between gap-4 overflow-hidden border-b border-garis bg-[#12100a] px-5 py-4 text-tinta md:gap-7 md:border-r md:border-b-0 md:p-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 hidden size-64 rounded-full bg-aksen/10 blur-3xl md:block"
      />

      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <EmblemWarung />
          <div>
            <span className="block font-judul text-sm font-extrabold tracking-tight sm:text-base md:text-lg">
              Asisten Restok Warung
            </span>
            <span className="block text-[11px] font-medium text-redup">
              Kasir &amp; belanja stok warung
            </span>
          </div>
        </div>
        <Link
          href="/"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-garis bg-latar/90 px-3.5 text-xs font-bold text-tinta transition-colors hover:border-aksen/60 hover:text-aksen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen"
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
            <path d="M10 3.5 5.5 8 10 12.5" />
          </svg>
          Kembali
        </Link>
      </div>

      <div className="relative z-10 hidden space-y-5 md:block">
        <div className="space-y-3">
          <p className="max-w-md font-judul text-3xl leading-[1.06] font-extrabold tracking-[-0.02em] text-tinta lg:text-4xl">
            {judul}
          </p>
          <p className="max-w-sm text-sm leading-relaxed text-redup">
            {deskripsi}
          </p>
        </div>

        <IlustrasiAuth />

        {/* Ringkasan alur nyata warung */}
        <ol className="space-y-2.5 rounded-2xl border border-garis/90 bg-latar/90 p-4 text-xs">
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

      <div className="relative z-10 hidden flex-wrap gap-x-5 gap-y-2 border-t border-garis pt-4 text-sm font-semibold text-aksen md:flex [&_a]:text-aksen">
        {children}
      </div>
    </aside>
  );
}
