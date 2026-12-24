import { JudulHalaman } from "@/components/admin/KontrolForm";
import TabelHarga from "@/components/penyalur/TabelHarga";

export default function HargaAgenPage() {
  return (
    <main className="space-y-4">
      <JudulHalaman judul="Harga barang" deskripsi="Tetapkan harga dan jumlah minimal pemesanan untuk barang katalog." />
      <TabelHarga />
    </main>
  );
}
