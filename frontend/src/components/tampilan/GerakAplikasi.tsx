"use client";

import { useEffect } from "react";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";

export default function GerakAplikasi() {
  const aktif = useBisaAnimasi();
  useEffect(() => {
    document.documentElement.dataset.gerak = String(aktif);
    return () => { delete document.documentElement.dataset.gerak; };
  }, [aktif]);
  return null;
}
