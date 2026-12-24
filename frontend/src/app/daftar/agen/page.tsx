"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { HasilSimpan, input, JudulHalaman, judulBagian, panel, sekunder, utama } from "@/components/admin/KontrolForm";
import KolomProfil from "@/components/penyalur/KolomProfil";
import { useSimpan } from "@/hooks/useSimpan";
import { api } from "@/lib/api";
import { bacaProfil } from "@/lib/penyalur";

export default function DaftarAgenPage() {
  const router = useRouter();
  const { simpan, sibuk, hasil } = useSimpan();
  return (
    <main className="min-h-dvh bg-latar px-4 py-5 font-warung sm:py-8">
      <div className="mx-auto max-w-4xl space-y-4">
        <JudulHalaman judul="Daftar sebagai Agen" deskripsi="Buat akun usaha untuk mengatur wilayah kirim dan harga barang." />
        <section className={panel}>
          <h2 className={judulBagian}>Data usaha</h2>
          <p className="my-3 rounded-xl bg-aksen-muda p-3 text-sm font-semibold text-aksen">Versi demo lomba. Jangan masukkan data asli.</p>
          <form onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void simpan(async () => {
              const isi = { ...bacaProfil(form), password: String(form.get("password") ?? "") };
              await api("/api/auth/daftar-agen", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(isi) });
              router.replace("/agen");
            });
          }}>
            <fieldset disabled={sibuk} className="space-y-3 text-sm font-semibold">
              <KolomProfil />
              <label className="block sm:max-w-sm">Password
                <input className={input} type="password" name="password" minLength={8} autoComplete="new-password" required aria-describedby="panjang-sandi" />
              </label>
              <p id="panjang-sandi" className="text-xs text-redup">Minimal 8 karakter</p>
              <HasilSimpan hasil={hasil} />
              <div className="flex flex-wrap gap-2">
                <button className={utama} type="submit">{sibuk ? "Mendaftarkan…" : "Daftar sebagai Agen"}</button>
                <Link href="/login" className={sekunder}>Sudah punya akun? Masuk</Link>
              </div>
            </fieldset>
          </form>
        </section>
      </div>
    </main>
  );
}
