"use client";

import Image from "next/image";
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
      className={`emblem-warung relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl border transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen ${latar === "terang" ? "border-garis bg-halus" : "border-garis bg-halus"}`}
    >
      <span aria-hidden="true" className="emblem-warung-objek relative block size-8">
        <span className="emblem-warung-depan absolute inset-0 grid place-items-center rounded-lg bg-permukaan">
          <Image src="/ikon-192.png" width={32} height={32} alt="" unoptimized className="rounded-lg" />
        </span>
        <span className="emblem-warung-belakang absolute inset-0 grid place-items-center rounded-lg bg-aksen font-judul text-xs font-extrabold tracking-wide text-di-aksen">
          RW
        </span>
      </span>
    </button>
  );
}
