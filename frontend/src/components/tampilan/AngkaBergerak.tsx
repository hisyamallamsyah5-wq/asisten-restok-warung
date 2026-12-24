"use client";

import { animate, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";

type Properti = {
  nilai: number;
  format?: (angka: number) => string;
  className?: string;
};

function AngkaBerjalan({ nilai, format = String, className }: Properti) {
  const elemen = useRef<HTMLSpanElement>(null);
  const terlihat = useInView(elemen, { once: true });
  const awal = useRef(0);
  const [tampil, aturTampil] = useState(0);

  useEffect(() => {
    if (!terlihat) return;
    const kontrol = animate(awal.current, nilai, {
      duration: 0.3,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (angka) => aturTampil(Math.round(angka)),
    });
    awal.current = nilai;
    return () => kontrol.stop();
  }, [terlihat, nilai]);

  return <span ref={elemen} className={className}>{format(tampil)}</span>;
}

// Angka yang menghitung naik saat terlihat. Di server, tes, atau saat gerak dikurangi, langsung menampilkan nilai akhir.
export default function AngkaBergerak({ nilai, format = String, className }: Properti) {
  const aktif = useBisaAnimasi();
  if (!aktif) return <span className={className}>{format(nilai)}</span>;
  return <AngkaBerjalan nilai={nilai} format={format} className={className} />;
}
