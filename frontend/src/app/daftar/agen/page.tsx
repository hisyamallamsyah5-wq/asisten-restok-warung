"use client";

import PengenalWarung from "@/components/tampilan/PengenalWarung";
import Muncul from "@/components/tampilan/Muncul";
import { IkonPanahKanan, IkonPeringatan } from "@/components/tampilan/Ikon";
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
    <main className="latar-titik grid min-h-dvh place-items-center bg-latar px-4 py-6 font-warung text-tinta sm:py-10">
      <Muncul gaya="skala" className="kartu mx-auto grid w-full max-w-6xl overflow-hidden shadow-[0_24px_80px_-32px_rgb(0_0_0/0.9)] md:grid-cols-[0.92fr_1.18fr]">
        <PengenalWarung
          judul="Jadi bagian dari rak warung."
          deskripsi="Kelola harga barang dan wilayah kirim agar warung dapat membandingkan penawaran Anda."
        >
          <Link href="/login" className="tautan-garis">Sudah punya akun? Masuk</Link>
          <Link href="/daftar" className="tautan-garis">Daftar warung baru</Link>
        </PengenalWarung>

        <div className="space-y-5 bg-permukaan p-5 sm:p-9">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <nav aria-label="Pilih halaman akun" className="grid w-full grid-cols-3 rounded-full border border-garis bg-latar p-1 text-center text-xs font-bold sm:inline-flex sm:w-auto">
              <Link href="/login" className="rounded-full px-2.5 py-1.5 text-redup transition-colors hover:text-tinta sm:px-3.5">
                Masuk
              </Link>
              <Link href="/daftar" className="rounded-full px-2.5 py-1.5 text-redup transition-colors hover:text-tinta sm:px-3.5">
                Daftar warung
              </Link>
              <Link href="/daftar/agen" aria-current="page" className="rounded-full bg-aksen px-2.5 py-1.5 text-di-aksen sm:px-3.5">
                Daftar Agen
              </Link>
            </nav>
            <Link
              href="/"
              className="hidden min-h-9 items-center gap-1.5 rounded-full border border-garis bg-latar px-3 text-xs font-bold text-redup transition-colors hover:border-aksen/60 hover:text-tinta md:inline-flex"
            >
              <span aria-hidden="true">←</span>
              Beranda
            </Link>
          </div>

          <JudulHalaman judul="Daftar sebagai Agen" deskripsi="Buat akun usaha untuk mengatur wilayah kirim dan harga barang." />

          <section className={panel}>
            <h2 className={judulBagian}>Data usaha</h2>
            <p className="my-3 flex items-center gap-2.5 rounded-xl border border-aksen/35 bg-aksen-muda px-3.5 py-2.5 text-xs font-semibold text-aksen sm:text-sm">
              <IkonPeringatan className="size-4 shrink-0" />
              <span>Versi demo lomba. Jangan masukkan data asli.</span>
            </p>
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
                <div className="flex flex-wrap gap-2 pt-1">
                  <button className={utama} type="submit">
                    {sibuk ? "Mendaftarkan…" : "Daftar sebagai Agen"}
                    {!sibuk && <IkonPanahKanan className="size-4" />}
                  </button>
                  <Link href="/login" className={sekunder}>Sudah punya akun? Masuk</Link>
                </div>
              </fieldset>
            </form>
          </section>
        </div>
      </Muncul>
    </main>
  );
}
