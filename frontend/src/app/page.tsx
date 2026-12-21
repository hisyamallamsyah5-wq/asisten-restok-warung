// Halaman awal: langsung ke layar kasir (FE-03).
import { redirect } from "next/navigation";

export default function Beranda() {
  redirect("/kasir");
}
