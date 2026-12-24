"use client";

import Image from "next/image";
import { useState, type PointerEvent } from "react";

export default function EmblemWarung({ latar = "gelap" }: { latar?: "gelap" | "terang" }) {
  const [terbalik, aturTerbalik] = useState(false);

  function miringkan({ currentTarget, clientX, clientY, pointerType }: PointerEvent<HTMLButtonElement>) {
    if (pointerType === "touch") return;
    const kotak = currentTarget.getBoundingClientRect();
    currentTarget.style.setProperty("--miring-x", `${(0.5 - (clientY - kotak.top) / kotak.height) * 26}deg`);
    currentTarget.style.setProperty("--miring-y", `${((clientX - kotak.left) / kotak.width - 0.5) * 26}deg`);
  }

  function luruskan({ currentTarget }: PointerEvent<HTMLButtonElement>) {
    currentTarget.style.removeProperty("--miring-x");
    currentTarget.style.removeProperty("--miring-y");
  }

  return (
    <button type="button" aria-label="Putar emblem warung" aria-pressed={terbalik} data-terbalik={terbalik}
      onClick={() => aturTerbalik((lama) => !lama)} onPointerMove={miringkan} onPointerLeave={luruskan} onPointerCancel={luruskan}
      className={`emblem-warung relative grid size-13 shrink-0 cursor-pointer place-items-center rounded-2xl ring-1 focus-visible:outline-2 focus-visible:outline-offset-3 ${latar === "terang" ? "bg-blue-50 ring-blue-200 focus-visible:outline-blue-700" : "bg-blue-900/65 ring-blue-300/55 focus-visible:outline-white"}`}>
      <span aria-hidden="true" className="emblem-warung-objek relative block size-10">
        <span className="emblem-warung-depan absolute inset-0 grid place-items-center rounded-xl bg-blue-800 shadow-[0_4px_0_#112758]">
          <Image src="/ikon-192.png" width={40} height={40} alt="" unoptimized className="rounded-xl" />
        </span>
        <span className="emblem-warung-belakang absolute inset-0 grid place-items-center rounded-xl bg-amber-200 font-judul text-sm font-bold text-blue-950 shadow-[0_4px_0_#b58d36]">
          RW
        </span>
      </span>
    </button>
  );
}
