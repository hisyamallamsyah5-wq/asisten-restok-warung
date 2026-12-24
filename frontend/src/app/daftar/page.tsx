"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import EmblemWarung from "@/components/EmblemWarung";
import StatusData from "@/components/admin/StatusData";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { api, ErrorApi } from "@/lib/api";
import type { Sesi, Wilayah } from "@/lib/types";

const kontrol = "mt-1 block min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";

export default function DaftarPage() {
  const router = useRouter();
  const { data: wilayah, error, muatUlang } = useDataAdmin<Wilayah[]>("/api/wilayah");
  const [memproses, aturMemproses] = useState(false);
  const [pesan, aturPesan] = useState("");
  const terkunci = useRef(false);

  async function daftar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (terkunci.current) return;
    const form = event.currentTarget;
    const isi = new FormData(form);
    const data = {
      nama_warung: String(isi.get("nama_warung") ?? "").trim(),
      wilayah_id: String(isi.get("wilayah_id") ?? ""),
      alamat: String(isi.get("alamat") ?? "").trim(),
      email: String(isi.get("email") ?? "").trim(),
      password: String(isi.get("password") ?? ""),
    };
    if (Object.values(data).some((nilai) => !nilai)) {
      aturPesan("Lengkapi semua kolom dan pilih wilayah.");
      return;
    }
    if ((form.elements.namedItem("email") as HTMLInputElement).validity.typeMismatch) {
      aturPesan("Masukkan alamat email yang benar.");
      return;
    }
    if (data.password.length < 8) {
      aturPesan("Password minimal 8 karakter.");
      return;
    }
    terkunci.current = true;
    aturMemproses(true);
    aturPesan("");
    try {
      await api<Sesi>("/api/auth/daftar", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
      });
      router.replace("/admin");
    } catch (gagal) {
      aturPesan(gagal instanceof ErrorApi && gagal.status === 409 ? "Email sudah terdaftar"
        : gagal instanceof Error ? gagal.message : "Gagal mendaftarkan warung");
      terkunci.current = false;
      aturMemproses(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-krem px-4 py-6 font-warung text-slate-950 sm:py-10">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm md:grid-cols-[2fr_3fr]">
        <aside className="flex flex-col justify-between gap-4 bg-blue-950 p-5 text-white sm:p-8">
          <div className="flex items-center gap-3 md:flex-col md:items-start">
            <EmblemWarung />
            <span className="font-judul text-xl font-bold md:text-3xl">Asisten Restok Warung</span>
          </div>
          <Link href="/login" className="inline-flex min-h-11 w-fit items-center rounded-lg px-2 text-sm font-semibold text-blue-100 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-white">Sudah punya akun? Masuk</Link>
        </aside>
        <section className="p-5 sm:p-8">
          <h1 className="font-judul text-3xl font-bold text-blue-950">Daftar warung</h1>
          <p className="mt-3 rounded-xl bg-amber-100 p-3 text-sm font-semibold text-amber-950">Versi demo lomba. Jangan masukkan data asli.</p>
          <form onSubmit={daftar} noValidate aria-busy={memproses} className="mt-4">
            <fieldset disabled={memproses} className="space-y-3 text-sm font-semibold">
              <label className="block">Nama warung<input name="nama_warung" required className={kontrol} /></label>
              {wilayah ? (
                <label className="block">Wilayah
                  <select name="wilayah_id" required defaultValue="" className={kontrol}>
                    <option value="">{wilayah.length ? "Pilih wilayah" : "Belum ada wilayah"}</option>
                    {wilayah.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
                  </select>
                </label>
              ) : <StatusData error={error} cobaLagi={muatUlang} memuat="Memuat pilihan wilayah…" />}
              <label className="block">Alamat<textarea name="alamat" required rows={2} className={`${kontrol} py-2`} /></label>
              <label className="block">Email<input name="email" type="email" autoComplete="username" required className={kontrol} /></label>
              <div>
                <label htmlFor="password-daftar">Password</label>
                <input id="password-daftar" name="password" type="password" autoComplete="new-password" minLength={8} required aria-describedby="bantuan-password" className={kontrol} />
                <p id="bantuan-password" className="mt-1 text-xs font-normal text-slate-600">Minimal 8 karakter</p>
              </div>
              {pesan && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-900">{pesan}</p>}
              <button type="submit" disabled={!wilayah?.length || memproses} className="min-h-12 w-full cursor-pointer rounded-xl bg-blue-900 px-4 font-bold text-white hover:bg-blue-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-70">
                {memproses ? "Mendaftarkan…" : "Daftar warung"}
              </button>
            </fieldset>
          </form>
        </section>
      </div>
    </main>
  );
}
