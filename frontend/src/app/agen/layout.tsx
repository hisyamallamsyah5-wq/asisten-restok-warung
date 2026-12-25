import type { ReactNode } from "react";
import PembatasPeran from "@/components/PembatasPeran";
import NavigasiPeran from "@/components/admin/NavigasiPeran";

export default function LayoutPenyalur({ children }: { children: ReactNode }) {
  return <PembatasPeran peran="penyalur">
    <div className="latar-titik min-h-dvh overflow-x-clip bg-latar font-warung text-tinta">
      <NavigasiPeran peran="penyalur" />
      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8">{children}</div>
    </div>
  </PembatasPeran>;
}
