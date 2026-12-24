"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Muncul from "./Muncul";

export default function TransisiHalaman({ children }: { children: ReactNode }) {
  const halaman = usePathname();
  return <Muncul key={halaman} className="min-w-0">{children}</Muncul>;
}
