"use client";

import { HasilSimpan, input, JudulHalaman, judulBagian, panel, utama } from "@/components/admin/KontrolForm";
import StatusData from "@/components/admin/StatusData";
import Muncul from "@/components/tampilan/Muncul";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { useSimpan } from "@/hooks/useSimpan";
import { api } from "@/lib/api";
import type { Pengguna } from "@/lib/types";

export default function PenggunaPage() {
  const daftar = useDataAdmin<Pengguna[]>("/api/pengguna");
  const { simpan, sibuk, hasil } = useSimpan();
  return (
    <main className="space-y-5">
      <JudulHalaman judul="Akun kasir" deskripsi="Tambahkan akun untuk petugas kasir di warung ini." />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Muncul as="section" gaya="naik" className={panel}>
          <h2 className={judulBagian}>Tambah kasir</h2>
          {process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && <p className="mt-2 text-sm text-aksen">Versi demo lomba. Jangan masukkan data asli.</p>}
          <form className="mt-4" onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const data = new FormData(form);
            const email = String(data.get("email")).trim();
            const password = String(data.get("password"));
            void simpan(async () => {
              const kasir = await api<Pengguna>("/api/pengguna", {
                method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }),
              });
              daftar.aturData((lama) => [...(lama ?? []), kasir]);
              form.reset();
            }, "Akun kasir berhasil dibuat.");
          }}>
            <fieldset disabled={sibuk || !daftar.data} className="space-y-4 text-sm font-semibold">
              <label className="block">Email<input name="email" type="email" required className={input} autoComplete="off" /></label>
              <label className="block">Password<input name="password" type="password" required minLength={8} className={input} autoComplete="new-password" /></label>
              <p className="text-xs text-redup">Minimal 8 karakter</p>
              <HasilSimpan hasil={hasil} />
              <button type="submit" className={utama}>{sibuk ? "Menyimpan…" : "Tambah kasir"}</button>
            </fieldset>
          </form>
        </Muncul>
        <Muncul as="section" gaya="naik" tunda={0.05} className={panel}>
          <h2 className={judulBagian}>Pengguna warung</h2>
          {!daftar.data ? <StatusData error={daftar.error} cobaLagi={daftar.muatUlang} memuat="Memuat akun…" /> :
            <ul className="mt-3 divide-y divide-garis">
              {daftar.data.length === 0 && <li role="status" className="py-4 text-sm text-redup">Belum ada akun kasir. Tambahkan akun lewat form di samping.</li>}
              {daftar.data.map(({ id, email, peran }) => (
                <li key={id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <span className="wrap-anywhere">{email}</span>
                  <span className="rounded-full bg-aksen-muda px-3 py-1 text-xs font-bold text-aksen">{peran === "pemilik" ? "Pemilik" : "Kasir"}</span>
                </li>
              ))}
            </ul>}
        </Muncul>
      </div>
    </main>
  );
}
