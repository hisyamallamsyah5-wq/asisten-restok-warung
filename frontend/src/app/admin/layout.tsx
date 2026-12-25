import type { ReactNode } from "react";
import TransisiHalaman from "@/components/tampilan/TransisiHalaman";
import NavAdmin from "@/components/NavAdmin";
import PembatasPeran from "@/components/PembatasPeran";

export default function LayoutAdmin({ children }: { children: ReactNode }) {
  return (
    <PembatasPeran peran="pemilik">
      <div className="latar-titik min-h-dvh overflow-x-clip bg-latar font-warung text-tinta lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
        <NavAdmin />
        <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-7 pb-28 lg:px-8 lg:pb-8"><TransisiHalaman>{children}</TransisiHalaman></div>
      </div>
    </PembatasPeran>
  );
}
