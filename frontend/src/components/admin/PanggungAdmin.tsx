import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useState, type PointerEvent } from "react";
import gaya from "./PanggungAdmin.module.css";

type Properti = {
  judul: string;
  deskripsi: string;
  varian?: "asisten" | "laporan" | "riwayat";
};

export default function PanggungAdmin({ judul, deskripsi, varian = "asisten" }: Properti) {
  const kurangiGerak = useReducedMotion();
  const [sudut, aturSudut] = useState(0);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const miringX = useSpring(x, { stiffness: 230, damping: 24 });
  const miringY = useSpring(y, { stiffness: 230, damping: 24 });

  function ikutiPenunjuk(event: PointerEvent<HTMLButtonElement>) {
    if (kurangiGerak || event.pointerType !== "mouse") return;
    const bidang = event.currentTarget.getBoundingClientRect();
    x.set((0.5 - (event.clientY - bidang.top) / bidang.height) * 26);
    y.set(((event.clientX - bidang.left) / bidang.width - 0.5) * 40);
  }

  function putar() {
    x.set(0);
    y.set(0);
    aturSudut((nilai) => nilai + 90);
  }

  return (
    <motion.header
      initial={kurangiGerak ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="grid overflow-hidden rounded-3xl border border-blue-950 bg-blue-950 text-white shadow-sm md:grid-cols-[minmax(0,1fr)_minmax(18rem,44%)]"
    >
      <div className="flex flex-col justify-center px-5 py-6 sm:px-8 sm:py-9">
        {varian === "asisten" && process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && (
          <span className="mb-3 w-fit rounded-full bg-amber-200 px-3 py-1 text-xs font-bold text-blue-950">Mode demo</span>
        )}
        <h1 className="font-judul text-4xl font-bold leading-[1.04] tracking-tight sm:text-5xl">{judul}</h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-blue-100 sm:text-base">{deskripsi}</p>
      </div>
      <button
        type="button"
        onClick={putar}
        onPointerMove={ikutiPenunjuk}
        onPointerLeave={() => { x.set(0); y.set(0); }}
        data-varian={varian}
        className={`${gaya.panggung} relative isolate flex cursor-pointer flex-col items-center justify-end px-4 pb-3 focus-visible:outline-3 focus-visible:-outline-offset-5 focus-visible:outline-amber-200 ${varian === "asisten" ? "min-h-55 md:min-h-64" : "min-h-44 md:min-h-53"}`}
      >
        <span aria-hidden="true" className={gaya.landasan} />
        <motion.span
          aria-hidden="true"
          className={gaya.adegan}
          initial={kurangiGerak ? false : { y: 28, scale: 0.75 }}
          animate={{ y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 153, damping: 15, delay: 0.12 }}
        >
          <motion.span
            className={gaya.penunjuk}
            style={kurangiGerak ? undefined : { rotateX: miringX, rotateY: miringY }}
          >
            <motion.span
              className={gaya.kotak}
              initial={kurangiGerak ? false : { rotateY: 105 }}
              animate={{ rotateX: -23, rotateY: sudut - 32 }}
              transition={kurangiGerak ? { duration: 0 } : { type: "spring", stiffness: 105, damping: 16 }}
            >
              <span className={`${gaya.sisi} ${gaya.depan}`}>
                <span className={gaya.label}><span /><span /><span /></span>
              </span>
              <span className={`${gaya.sisi} ${gaya.belakang}`} />
              <span className={`${gaya.sisi} ${gaya.kanan}`} />
              <span className={`${gaya.sisi} ${gaya.kiri}`} />
              <span className={`${gaya.sisi} ${gaya.atas}`} />
              <span className={`${gaya.sisi} ${gaya.bawah}`} />
            </motion.span>
          </motion.span>
        </motion.span>
        <span className="relative flex min-h-10 items-center gap-2 rounded-full border border-blue-300/60 bg-blue-950 px-4 text-xs font-bold text-white">
          <span aria-hidden="true" className="text-base leading-none text-amber-200">↻</span> Putar kotak 3D
        </span>
      </button>
    </motion.header>
  );
}
