"use client";

import { createElement, type CSSProperties, type PointerEventHandler, type ReactNode } from "react";
import { motion, type Variants } from "motion/react";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";

// Animasi ringan ala motion.dev: hanya mengubah transform dan opacity (60fps, tanpa blur/clip-path).
export type GayaMuncul = "naik" | "kiri" | "kanan" | "skala";

const peta = {
  div: motion.div,
  section: motion.section,
  article: motion.article,
  header: motion.header,
  ul: motion.ul,
  ol: motion.ol,
  li: motion.li,
  dl: motion.dl,
  form: motion.form,
};

type Tag = keyof typeof peta;

const pegas = { duration: 0.3, ease: "easeOut" as const };

function varian(gaya: GayaMuncul, tunda: number): Variants {
  const sembunyi: Record<GayaMuncul, { opacity: number; x?: number; y?: number; scale?: number }> = {
    naik: { opacity: 0, y: 18 },
    kiri: { opacity: 0, x: -20 },
    kanan: { opacity: 0, x: 20 },
    skala: { opacity: 0, scale: 0.96, y: 10 },
  };
  return {
    sembunyi: sembunyi[gaya],
    tampil: { opacity: 1, x: 0, y: 0, scale: 1, transition: { ...pegas, delay: tunda } },
  };
}

const varianDaftar: Variants = {
  sembunyi: {},
  tampil: { transition: { staggerChildren: 0.045, delayChildren: 0.02 } },
};

type Properti = {
  as?: Tag;
  layout?: boolean | "position";
  gaya?: GayaMuncul;
  tunda?: number;
  daftar?: boolean;
  anak?: boolean;
  className?: string;
  style?: CSSProperties;
  onPointerMove?: PointerEventHandler<HTMLElement>;
  onPointerLeave?: PointerEventHandler<HTMLElement>;
  id?: string;
  "data-cetak"?: string;
  role?: string;
  tabIndex?: number;
  "aria-labelledby"?: string;
  "aria-label"?: string;
  children?: ReactNode;
};

export default function Muncul({ layout, as = "div", gaya = "naik", tunda = 0, daftar = false, anak = false, children, ...lain }: Properti) {
  const aktif = useBisaAnimasi();
  if (!aktif) return createElement(as, lain, children);

  const Komponen = peta[as];
  if (anak) return <Komponen initial="sembunyi" animate="tampil" layout={layout} variants={varian(gaya, tunda)} {...lain}>{children}</Komponen>;
  return (
    <Komponen
      layout={layout}
      initial="sembunyi"
      whileInView="tampil"
      viewport={{ once: true, amount: 0.08 }}
      variants={daftar ? varianDaftar : varian(gaya, tunda)}
      {...lain}
    >
      {children}
    </Komponen>
  );
}
