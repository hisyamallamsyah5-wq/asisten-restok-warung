"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { api, ErrorApi } from "@/lib/api";
import { tujuanPeran } from "@/lib/sesi";
import PengenalWarung from "@/components/tampilan/PengenalWarung";
import Muncul from "@/components/tampilan/Muncul";
import { IkonPanahKanan } from "@/components/tampilan/Ikon";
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
  const [lihatSandi, aturLihatSandi] = useState(false);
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
    <main className="latar-titik grid min-h-dvh place-items-center bg-latar px-4 py-6 font-warung text-tinta sm:py-10">
      <Muncul gaya="skala" className="kartu grid w-full max-w-6xl overflow-hidden shadow-[0_24px_80px_-32px_rgb(0_0_0/0.9)] md:grid-cols-[1.02fr_1fr]">
        <PengenalWarung
          judul="Warung jalan. Stok aman. Pikiran tenang."
          deskripsi="Catat penjualan harian dan biarkan Asisten membantu menyiapkan restok. Keputusan tetap di tangan Anda."
        >
          <Link href="/daftar" className="tautan-garis">Daftar warung baru</Link>
          <Link href="/daftar/agen" className="tautan-garis">Daftar sebagai Agen</Link>
        </PengenalWarung>

        <section aria-labelledby="judul-login" className="flex flex-col justify-center bg-permukaan p-5 sm:p-10">
          {/* Pengalih halaman autentikasi + tombol kembali */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 sm:mb-7">
            <nav aria-label="Pilih halaman akun" className="grid w-full grid-cols-3 rounded-full border border-garis bg-latar p-1 text-center text-xs font-bold sm:inline-flex sm:w-auto">
              <Link href="/login" aria-current="page" className="rounded-full bg-aksen px-2.5 py-1.5 text-di-aksen sm:px-3.5">
                Masuk
              </Link>
              <Link href="/daftar" className="rounded-full px-2.5 py-1.5 text-redup transition-colors hover:text-tinta sm:px-3.5">
                Daftar warung
              </Link>
              <Link href="/daftar/agen" className="rounded-full px-2.5 py-1.5 text-redup transition-colors hover:text-tinta sm:px-3.5">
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

          <h1 id="judul-login" className="font-judul text-3xl font-extrabold tracking-tight text-tinta">
            Masuk ke akun
          </h1>
          <p className="mt-1.5 text-sm text-redup">
            Masukkan email dan password akun warung, kasir, Agen, atau pengelola Anda.
          </p>

          <form onSubmit={masuk} noValidate className="mt-6 space-y-4" aria-busy={memproses}>
            <div>
              <label htmlFor="email" className="text-sm font-bold text-tinta">Email</label>
              <input
                ref={kolomEmail}
                id="email"
                name="email"
                type="email"
                placeholder="nama@warung.test"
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
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="password" className="text-sm font-bold text-tinta">Password</label>
                <button
                  type="button"
                  onClick={() => aturLihatSandi((v) => !v)}
                  className="cursor-pointer text-xs font-semibold text-redup transition-colors hover:text-aksen"
                >
                  {lihatSandi ? "Sembunyikan" : "Tampilkan"}
                </button>
              </div>
              <input
                ref={kolomPassword}
                id="password"
                name="password"
                type={lihatSandi ? "text" : "password"}
                placeholder="Masukkan password"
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
              {!memproses && <IkonPanahKanan className="size-4" />}
            </button>

            {process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && (
              <div className="space-y-2.5 border-t border-garis pt-4">
                <p className="text-xs font-bold text-redup">Isi cepat akun demo</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    { akun: akunDemo, label: "Isi akun pemilik demo", peran: "Pemilik" },
                    { akun: akunKasir, label: "Isi akun kasir demo", peran: "Kasir" },
                    { akun: akunAgen, label: "Isi akun Agen demo", peran: "Agen" },
                    { akun: akunPengelola, label: "Isi akun pengelola demo", peran: "Pengelola" },
                  ].map(({ akun, label, peran }) => (
                    <button
                      key={akun.email}
                      type="button"
                      disabled={memproses}
                      onClick={() => { aturEmail(akun.email); aturPassword(akun.password); aturPesan(undefined); }}
                      className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl border border-garis bg-latar px-3.5 text-left text-xs font-bold text-tinta transition-colors hover:border-aksen/60 hover:bg-halus disabled:opacity-50"
                    >
                      <span>{label}</span>
                      <span className="rounded-md bg-halus px-1.5 py-0.5 font-mono text-[10px] text-aksen">
                        {peran}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </form>
        </section>
      </Muncul>
    </main>
  );
}
