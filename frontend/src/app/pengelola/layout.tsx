import type { ReactNode } from "react";
import PembatasPeran from "@/components/PembatasPeran";
import NavigasiPeran from "@/components/admin/NavigasiPeran";

export default function LayoutPengelola({ children }: { children: ReactNode }) {
  return <PembatasPeran peran="pengelola">
    <div className="min-h-dvh bg-latar font-warung">
      <NavigasiPeran peran="pengelola" />
      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8">{children}</div>
    </div>
  </PembatasPeran>;
}
