import type { PenyalurIsi, StatusPenyalur } from "./types";

export const labelVerifikasi: Record<StatusPenyalur, string> = {
  menunggu: "Menunggu verifikasi",
  terverifikasi: "Terverifikasi",
  ditolak: "Ditolak",
};

export function bacaProfil(form: FormData): PenyalurIsi {
  const teks = (nama: string) => String(form.get(nama) ?? "").trim();
  return { nama: teks("nama"), telepon: teks("telepon"), nib: teks("nib"), alamat: teks("alamat"), email: teks("email") };
}
