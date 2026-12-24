"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { motion, useDragControls } from "motion/react";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";

export default function LembarKeranjang({ tutup, children }: { tutup: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const gerak = useBisaAnimasi();
  const seret = useDragControls();
  useEffect(() => { dialog.current?.showModal(); }, []);
  const isi = <>
    <div className="flex items-center justify-between border-b border-garis px-4">
      <button type="button" className="min-h-11 min-w-11 touch-none" aria-label="Geser untuk menutup keranjang"
        onClick={() => dialog.current?.close()} onPointerDown={(event) => { if (gerak) seret.start(event); }}>
        <span aria-hidden="true" className="mx-auto block h-1 w-10 rounded-full bg-redup" />
      </button>
      <h2 id="judul-lembar-keranjang" className="sr-only">Keranjang belanja</h2>
      <button type="button" className="tombol-kedua my-2" onClick={() => dialog.current?.close()}>Tutup keranjang</button>
    </div>
    <div className="max-h-[75dvh] overflow-y-auto overscroll-contain p-3">{children}</div>
  </>;
  return <dialog ref={dialog} aria-labelledby="judul-lembar-keranjang" onClose={tutup}
    onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
    className="lembar-keranjang border border-garis bg-permukaan p-0 text-tinta shadow-2xl backdrop:bg-black/75">
    {gerak ? <motion.div drag="y" dragListener={false} dragControls={seret} dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={0.2} onDragEnd={(_, info) => { if (info.offset.y > 75 || info.velocity.y > 650) dialog.current?.close(); }}
      initial={{ y: 36, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.25 }}>
      {isi}
    </motion.div> : isi}
  </dialog>;
}
