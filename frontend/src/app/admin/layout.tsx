import type { ReactNode } from "react";
import NavAdmin from "@/components/NavAdmin";

export default function LayoutAdmin({ children }: { children: ReactNode }) {
  return (
    <>
      <NavAdmin />
      <div className="mx-auto max-w-6xl">{children}</div>
    </>
  );
}
