"use client";

import { useState, type ReactNode } from "react";
import NavAdmin from "@/components/NavAdmin";
import TransisiHalaman from "@/components/tampilan/TransisiHalaman";

export default function KerangkaAdmin({ children }: { children: ReactNode }) {
  const [ciut, aturCiut] = useState(false);

  return (
    <div className="latar-titik min-h-dvh overflow-x-clip bg-latar font-warung text-tinta lg:flex">
      <NavAdmin ciut={ciut} ubahCiut={() => aturCiut((lama) => !lama)} />
      <div className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-6xl px-4 py-5 pb-28 sm:px-6 sm:py-7 lg:px-8 lg:pb-8">
          <TransisiHalaman>{children}</TransisiHalaman>
        </div>
      </div>
    </div>
  );
}
