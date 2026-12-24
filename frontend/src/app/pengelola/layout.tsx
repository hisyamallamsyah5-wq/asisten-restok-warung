import type { ReactNode } from "react";
import PembatasPeran from "@/components/PembatasPeran";

export default function LayoutPengelola({ children }: { children: ReactNode }) {
  return <PembatasPeran peran="pengelola">{children}</PembatasPeran>;
}
