"use client";

import { useState } from "react";

export default function EmblemWarung({ latar = "gelap" }: { latar?: "gelap" | "terang" }) {
  const [terbalik, aturTerbalik] = useState(false);

  return (
    <button
      type="button"
      aria-label="Putar emblem warung"
      aria-pressed={terbalik}
      data-terbalik={terbalik}
      onClick={() => aturTerbalik((lama) => !lama)}
      className={`emblem-warung relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl border transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen ${latar === "terang" ? "border-latar/20 bg-latar" : "border-garis bg-halus"}`}
    >
      <span aria-hidden="true" className="emblem-warung-objek relative block size-9">
        <span className="emblem-warung-depan absolute inset-0 grid place-items-center">
          <svg viewBox="0 0 64 64" className="size-9" fill="none">
            <rect x="2" y="2" width="60" height="60" rx="14" fill="#0b0b0c" stroke="#2e2e36" strokeWidth="2" />
            <path d="M15.5 13H23.75L21 27.5H10.5L15.5 13Z" fill="#facc15" />
            <path d="M23.75 13H32V27.5H21L23.75 13Z" fill="#fff8e7" />
            <path d="M32 13H40.25L43 27.5H32V13Z" fill="#facc15" />
            <path d="M40.25 13H48.5L53.5 27.5H43L40.25 13Z" fill="#fff8e7" />
            <path d="M10.5 27.5A5.25 3 0 0 0 21 27.5Z" fill="#facc15" />
            <path d="M21 27.5A5.5 3 0 0 0 32 27.5Z" fill="#fff8e7" />
            <path d="M32 27.5A5.5 3 0 0 0 43 27.5Z" fill="#facc15" />
            <path d="M43 27.5A5.25 3 0 0 0 53.5 27.5Z" fill="#fff8e7" />
            <rect x="14.5" y="32.5" width="35" height="19" rx="3" fill="#1c1c21" stroke="#fff8e7" strokeWidth="2.2" />
            <rect x="18.5" y="37" width="13.5" height="4" rx="1.2" fill="#fff8e7" />
            <rect x="18.5" y="43.5" width="10" height="4" rx="1.2" fill="#71717a" />
            <rect x="35.5" y="37" width="10.5" height="10.5" rx="2" fill="#facc15" />
            <path d="M38.2 42.3 40 44.2 43.4 40.2" stroke="#0b0b0c" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="emblem-warung-belakang absolute inset-0 grid place-items-center rounded-lg bg-aksen font-judul text-xs font-extrabold tracking-tight text-di-aksen">
          RW
        </span>
      </span>
    </button>
  );
}
