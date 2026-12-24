import type { ReactNode } from "react";
import PembatasPeran from "@/components/PembatasPeran";

export default function LayoutPenyalur({ children }: { children: ReactNode }) {
  return <PembatasPeran peran="penyalur">{children}</PembatasPeran>;
}
