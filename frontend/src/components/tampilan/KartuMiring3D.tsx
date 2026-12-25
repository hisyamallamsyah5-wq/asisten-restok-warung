"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";

type Properti = {
  className?: string;
  children: ReactNode;
};

// Pembungkus kartu miring 3D (maks 6 derajat) khusus mouse.
// Mengubah CSS variable langsung pada elemen tanpa setState per gerakan pointer.
export default function KartuMiring3D({ className = "", children }: Properti) {
  const gerak = useBisaAnimasi();
  const kotakRef = useRef<HTMLDivElement>(null);

  function ikuti(event: PointerEvent<HTMLDivElement>) {
    if (!gerak || event.pointerType !== "mouse" || !kotakRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    const rx = Math.max(-6, Math.min(6, -py * 12));
    const ry = Math.max(-6, Math.min(6, px * 12));
    kotakRef.current.style.setProperty("--miring-rx", `${rx.toFixed(2)}deg`);
    kotakRef.current.style.setProperty("--miring-ry", `${ry.toFixed(2)}deg`);
  }

  function reset() {
    if (!kotakRef.current) return;
    kotakRef.current.style.setProperty("--miring-rx", "0deg");
    kotakRef.current.style.setProperty("--miring-ry", "0deg");
  }

  return (
    <div
      onPointerMove={ikuti}
      onPointerLeave={reset}
      style={{ perspective: "900px" }}
      className={className}
    >
      <div
        ref={kotakRef}
        className="h-full"
        style={
          gerak
            ? {
                transform: "rotateX(var(--miring-rx, 0deg)) rotateY(var(--miring-ry, 0deg))",
                transition: "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
              }
            : undefined
        }
      >
        {children}
      </div>
    </div>
  );
}
