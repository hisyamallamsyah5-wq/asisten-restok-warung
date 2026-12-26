"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import PengenalWarung from "@/components/tampilan/PengenalWarung";
import StatusData from "@/components/admin/StatusData";
import Muncul from "@/components/tampilan/Muncul";
import { IkonPanahKanan, IkonPeringatan } from "@/components/tampilan/Ikon";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { api, ErrorApi } from "@/lib/api";
import type { Sesi, Wilayah } from "@/lib/types";

export default function DaftarPage() {
  const router = useRouter();
  const { data: wilayah, error, muatUlang } = useDataAdmin<Wilayah[]>("/api/wilayah");
  const [memproses, aturMemproses] = useState(false);
  const [lihatSandi, aturLihatSandi] = useState(false);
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
    <main className="latar-titik grid min-h-dvh place-items-center bg-latar px-4 py-6 font-warung text-tinta sm:py-10">
      <Muncul gaya="skala" className="kartu grid w-full max-w-6xl overflow-hidden shadow-[0_24px_80px_-32px_rgb(0_0_0/0.9)] md:grid-cols-[1.02fr_1fr]">
        <PengenalWarung
          judul="Warung kecil, langkah besar."
          deskripsi="Mulai dari barang di rak Anda. Catat penjualan dan siapkan restok dalam satu tempat."
        >
          <Link href="/login" className="tautan-garis">Sudah punya akun? Masuk</Link>
          <Link href="/daftar/agen" className="tautan-garis">Daftar sebagai Agen</Link>
        </PengenalWarung>

        <section className="flex flex-col justify-center bg-permukaan p-5 sm:p-10">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 sm:mb-6">
            <nav aria-label="Pilih halaman akun" className="grid w-full grid-cols-3 rounded-full border border-garis bg-latar p-1 text-center text-xs font-bold sm:inline-flex sm:w-auto">
              <Link href="/login" className="rounded-full px-2.5 py-1.5 text-redup transition-colors hover:text-tinta sm:px-3.5">
                Masuk
              </Link>
              <Link href="/daftar" aria-current="page" className="rounded-full bg-aksen px-2.5 py-1.5 text-di-aksen sm:px-3.5">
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

          <h1 className="font-judul text-3xl font-extrabold tracking-tight text-tinta">Daftar warung</h1>
          <p className="mt-1.5 text-sm text-redup">Buat akun pemilik untuk mulai mencatat kasir dan stok.</p>

          <p className="mt-4 flex items-center gap-2.5 rounded-xl border border-aksen/35 bg-aksen-muda px-3.5 py-2.5 text-xs font-semibold text-aksen sm:text-sm">
            <IkonPeringatan className="size-4 shrink-0" />
            <span>Versi demo lomba. Jangan masukkan data asli.</span>
          </p>

          <form onSubmit={daftar} noValidate aria-busy={memproses} className="mt-5">
            <fieldset disabled={memproses} className="space-y-3.5 text-sm font-bold text-tinta">
              <div className="grid gap-3.5 sm:grid-cols-2">
                <label className="block">
                  Nama warung
                  <input name="nama_warung" placeholder="Warung Berkah" required className="kolom mt-1.5" />
                </label>
                {wilayah ? (
                  <label className="block">
                    Wilayah
                    <select name="wilayah_id" required defaultValue="" className="kolom mt-1.5">
                      <option value="">{wilayah.length ? "Pilih wilayah" : "Belum ada wilayah"}</option>
                      {wilayah.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
                    </select>
                  </label>
                ) : (
                  <div className="flex items-end">
                    <StatusData error={error} cobaLagi={muatUlang} memuat="Memuat pilihan wilayah…" />
                  </div>
                )}
              </div>

              <label className="block">
                Alamat
                <textarea name="alamat" placeholder="Jl. Melati No. 12" required rows={2} className="kolom mt-1.5 py-2.5" />
              </label>

              <label className="block">
                Email
                <input name="email" type="email" placeholder="pemilik@warung.test" autoComplete="username" required className="kolom mt-1.5" />
              </label>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="password-daftar">Password</label>
                  <button
                    type="button"
                    onClick={() => aturLihatSandi((v) => !v)}
                    className="cursor-pointer text-xs font-semibold text-redup transition-colors hover:text-aksen"
                  >
                    {lihatSandi ? "Sembunyikan" : "Tampilkan"}
                  </button>
                </div>
                <input
                  id="password-daftar"
                  name="password"
                  type={lihatSandi ? "text" : "password"}
                  placeholder="Minimal 8 karakter"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  aria-describedby="bantuan-password"
                  className="kolom mt-1.5"
                />
                <p id="bantuan-password" className="mt-1 text-xs font-medium text-redup">Minimal 8 karakter</p>
              </div>

              {pesan && (
                <p role="alert" className="rounded-xl border border-rose-900/70 bg-bahaya-latar p-3 text-sm font-semibold text-bahaya">
                  {pesan}
                </p>
              )}

              <button type="submit" disabled={!wilayah?.length || memproses} className="tombol-utama min-h-12 w-full">
                {memproses ? "Mendaftarkan…" : "Daftar warung"}
                {!memproses && <IkonPanahKanan className="size-4" />}
              </button>
            </fieldset>
          </form>
        </section>
      </Muncul>
    </main>
  );
}
