import { JudulHalaman } from "@/components/admin/KontrolForm";
import FormProfil from "@/components/penyalur/FormProfil";

export default function ProfilAgenPage() {
  return (
    <main className="space-y-4">
      <JudulHalaman judul="Profil Agen" deskripsi="Lihat status verifikasi dan atur wilayah kirim serta ongkir usaha." />
      <FormProfil />
    </main>
  );
}
