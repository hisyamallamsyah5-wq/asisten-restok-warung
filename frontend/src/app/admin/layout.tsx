import type { ReactNode } from "react";
import KerangkaAdmin from "@/components/KerangkaAdmin";
import PembatasPeran from "@/components/PembatasPeran";

export default function LayoutAdmin({ children }: { children: ReactNode }) {
  return (
    <PembatasPeran peran="pemilik">
      <KerangkaAdmin>{children}</KerangkaAdmin>
    </PembatasPeran>
  );
}
