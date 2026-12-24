import { useRef, useState } from "react";

export function useSimpan() {
  const aktif = useRef(false);
  const [sibuk, aturSibuk] = useState(false);
  const [hasil, aturHasil] = useState<{ teks: string; gagal: boolean } | null>(null);

  async function simpan(aksi: () => Promise<void>, pesan = "") {
    if (aktif.current) return;
    aktif.current = true;
    aturSibuk(true);
    aturHasil(null);
    try {
      await aksi();
      if (pesan) aturHasil({ teks: pesan, gagal: false });
    } catch (gagal) {
      aturHasil({ teks: gagal instanceof Error ? gagal.message : "Perubahan gagal disimpan", gagal: true });
    } finally {
      aktif.current = false;
      aturSibuk(false);
    }
  }

  return { simpan, sibuk, hasil, bersihkan: () => aturHasil(null) };
}
