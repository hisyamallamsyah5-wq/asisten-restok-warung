"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { api, ErrorApi } from "@/lib/api";
import { tujuanPeran } from "@/lib/sesi";
import EmblemWarung from "@/components/EmblemWarung";
import akunDemo from "@/mock/akun.json";
import akunKasir from "@/mock/akun-kasir.json";
import akunAgen from "@/mock/akun-agen.json";
import akunPengelola from "@/mock/akun-pengelola.json";
import type { Sesi } from "@/lib/types";

const gayaInput = "mt-2 min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base text-slate-950 aria-invalid:border-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";

export default function LoginPage() {
  const router = useRouter();
  const kolomEmail = useRef<HTMLInputElement>(null);
  const kolomPassword = useRef<HTMLInputElement>(null);
  const sedangMengirim = useRef(false);
  const [email, aturEmail] = useState("");
  const [password, aturPassword] = useState("");
  const [pesan, aturPesan] = useState<{ teks: string; kolom?: "email" | "password" | "keduanya" }>();
  const [memproses, aturMemproses] = useState(false);

  async function masuk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sedangMengirim.current) return;

    if (!email.trim() || kolomEmail.current?.validity.typeMismatch) {
      aturPesan({ teks: "Masukkan alamat email yang benar", kolom: "email" });
      kolomEmail.current?.focus();
      return;
    }
    if (!password) {
      aturPesan({ teks: "Masukkan password", kolom: "password" });
      kolomPassword.current?.focus();
      return;
    }

    sedangMengirim.current = true;
    aturMemproses(true);
    aturPesan(undefined);
    try {
      const sesi = await api<Sesi>("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      router.replace(tujuanPeran[sesi.peran]);
    } catch (error) {
      aturPesan(error instanceof ErrorApi && error.status === 401
        ? { teks: "Email atau password salah", kolom: "keduanya" }
        : { teks: error instanceof Error ? error.message : "Gagal masuk" });
      sedangMengirim.current = false;
      aturMemproses(false);
    }
  }

  const emailTidakValid = pesan?.kolom === "email" || pesan?.kolom === "keduanya";
  const passwordTidakValid = pesan?.kolom === "password" || pesan?.kolom === "keduanya";

  return (
    <main className="grid min-h-dvh place-items-center bg-krem px-4 py-6 font-warung text-slate-950 sm:py-10">
      <div className="grid w-full max-w-3xl overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm md:grid-cols-[2fr_3fr]">
        <div className="flex flex-col justify-between gap-4 bg-blue-950 p-5 text-white sm:p-8">
          <div className="flex items-center gap-3 md:flex-col md:items-start">
            <EmblemWarung />
            <span className="font-judul text-xl font-bold md:text-3xl md:leading-tight">Asisten Restok Warung</span>
          </div>
          <Link href="/daftar" className="inline-flex min-h-11 w-fit items-center rounded-lg px-2 text-sm font-semibold text-blue-100 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            Daftar warung
          </Link>
          <Link href="/daftar/agen" className="inline-flex min-h-11 w-fit items-center rounded-lg px-2 text-sm font-semibold text-blue-100 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            Daftar sebagai Agen
          </Link>
        </div>
        <section aria-labelledby="judul-login" className="p-5 sm:p-8">
          <h1 id="judul-login" className="font-judul text-3xl font-bold text-blue-950">Masuk ke akun</h1>
          <form onSubmit={masuk} noValidate className="mt-5 space-y-4" aria-busy={memproses}>
            <div>
              <label htmlFor="email" className="text-sm font-semibold">Email</label>
              <input
                ref={kolomEmail}
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                value={email}
                required
                readOnly={memproses}
                aria-invalid={emailTidakValid}
                aria-describedby={emailTidakValid ? "pesan-login" : undefined}
                onChange={(event) => { aturEmail(event.target.value); aturPesan(undefined); }}
                className={gayaInput}
              />
            </div>
            <div>
              <label htmlFor="password" className="text-sm font-semibold">Password</label>
              <input
                ref={kolomPassword}
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                required
                readOnly={memproses}
                aria-invalid={passwordTidakValid}
                aria-describedby={passwordTidakValid ? "pesan-login" : undefined}
                onChange={(event) => { aturPassword(event.target.value); aturPesan(undefined); }}
                className={gayaInput}
              />
            </div>
            {pesan && <p id="pesan-login" role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-900">{pesan.teks}</p>}
            <button type="submit" disabled={memproses} className="min-h-12 w-full cursor-pointer rounded-xl bg-blue-900 px-4 font-bold text-white hover:bg-blue-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-default disabled:opacity-70">
              {memproses ? "Sedang masuk…" : "Masuk"}
            </button>
            {process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && (
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { akun: akunDemo, label: "Isi akun pemilik demo" },
                  { akun: akunKasir, label: "Isi akun kasir demo" },
                  { akun: akunAgen, label: "Isi akun Agen demo" },
                  { akun: akunPengelola, label: "Isi akun pengelola demo" },
                ].map(({ akun, label }) => (
                  <button key={akun.email}
                    type="button"
                    disabled={memproses}
                    onClick={() => { aturEmail(akun.email); aturPassword(akun.password); aturPesan(undefined); }}
                    className="min-h-11 cursor-pointer rounded-xl border border-blue-200 bg-blue-50 px-2 py-1.5 text-sm font-semibold text-blue-900 hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-default disabled:opacity-70"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </form>
        </section>
      </div>
    </main>
  );
}
