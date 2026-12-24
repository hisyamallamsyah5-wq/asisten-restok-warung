"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { api, ErrorApi } from "@/lib/api";
import { tujuanPeran } from "@/lib/sesi";
import EmblemWarung from "@/components/EmblemWarung";
import Muncul from "@/components/tampilan/Muncul";
import akunDemo from "@/mock/akun.json";
import akunKasir from "@/mock/akun-kasir.json";
import akunAgen from "@/mock/akun-agen.json";
import akunPengelola from "@/mock/akun-pengelola.json";
import type { Sesi } from "@/lib/types";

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
    <main className="grid min-h-dvh place-items-center bg-latar px-4 py-6 font-warung text-tinta sm:py-10">
      <Muncul gaya="skala" className="kartu grid w-full max-w-4xl overflow-hidden md:grid-cols-[0.95fr_1.15fr]">
        <div className="flex flex-col justify-between gap-6 border-b border-garis bg-halus p-6 text-tinta sm:p-8 md:border-r md:border-b-0">
          <div className="flex items-center gap-3">
            <EmblemWarung />
            <span className="font-judul text-lg font-extrabold tracking-tight">Asisten Restok Warung</span>
          </div>

          <div className="space-y-2.5">
            <p className="font-judul text-2xl leading-snug font-extrabold tracking-tight text-tinta sm:text-3xl">
              Catat penjualan, pantau stok, dan susun restok lebih tenang.
            </p>
            <p className="text-sm leading-relaxed text-redup">
              Kasir harian untuk meja depan dan Asisten untuk membantu pemilik membandingkan harga Agen.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-3 border-t border-garis pt-4">
            <Link href="/daftar" className="tautan-garis text-sm text-aksen hover:text-yellow-300">
              Daftar warung baru
            </Link>
            <Link href="/daftar/agen" className="tautan-garis text-sm text-aksen hover:text-yellow-300">
              Daftar sebagai Agen
            </Link>
          </div>
        </div>

        <section aria-labelledby="judul-login" className="flex flex-col justify-center p-6 sm:p-9">
          <h1 id="judul-login" className="font-judul text-3xl font-extrabold tracking-tight text-tinta">
            Masuk ke akun
          </h1>
          <p className="mt-1.5 text-sm text-redup">
            Masukkan email dan password akun Anda.
          </p>

          <form onSubmit={masuk} noValidate className="mt-6 space-y-4" aria-busy={memproses}>
            <div>
              <label htmlFor="email" className="text-sm font-bold text-tinta">Email</label>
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
                className="kolom mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="password" className="text-sm font-bold text-tinta">Password</label>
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
                className="kolom mt-1.5"
              />
            </div>
            {pesan && (
              <p id="pesan-login" role="alert" className="rounded-xl border border-rose-900/70 bg-bahaya-latar p-3 text-sm font-semibold text-bahaya">
                {pesan.teks}
              </p>
            )}
            <button type="submit" disabled={memproses} className="tombol-utama min-h-12 w-full">
              {memproses ? "Sedang masuk…" : "Masuk"}
            </button>
            {process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && (
              <div className="grid gap-2 pt-1 sm:grid-cols-2">
                {[
                  { akun: akunDemo, label: "Isi akun pemilik demo" },
                  { akun: akunKasir, label: "Isi akun kasir demo" },
                  { akun: akunAgen, label: "Isi akun Agen demo" },
                  { akun: akunPengelola, label: "Isi akun pengelola demo" },
                ].map(({ akun, label }) => (
                  <button
                    key={akun.email}
                    type="button"
                    disabled={memproses}
                    onClick={() => { aturEmail(akun.email); aturPassword(akun.password); aturPesan(undefined); }}
                    className="tombol-kedua text-xs sm:text-sm"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </form>
        </section>
      </Muncul>
    </main>
  );
}
