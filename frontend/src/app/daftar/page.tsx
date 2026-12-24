"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import EmblemWarung from "@/components/EmblemWarung";
import StatusData from "@/components/admin/StatusData";
import Muncul from "@/components/tampilan/Muncul";
import { IkonPeringatan } from "@/components/tampilan/Ikon";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { api, ErrorApi } from "@/lib/api";
import type { Sesi, Wilayah } from "@/lib/types";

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
    <main className="grid min-h-dvh place-items-center bg-latar px-4 py-6 font-warung text-tinta sm:py-10">
      <Muncul gaya="skala" className="kartu grid w-full max-w-4xl overflow-hidden md:grid-cols-[0.9fr_1.2fr]">
        <aside className="flex flex-col justify-between gap-6 border-b border-garis bg-halus p-6 text-tinta sm:p-8 md:border-r md:border-b-0">
          <div className="flex items-center gap-3">
            <EmblemWarung />
            <span className="font-judul text-lg font-extrabold tracking-tight">Asisten Restok Warung</span>
          </div>

          <div className="space-y-2.5">
            <p className="font-judul text-2xl leading-snug font-extrabold tracking-tight text-tinta sm:text-3xl">
              Daftarkan warung dan mulai catat stok harian.
            </p>
            <p className="text-sm leading-relaxed text-redup">
              Data tiap warung dipisahkan otomatis, siap dipakai dari HP maupun laptop.
            </p>
          </div>

          <div className="border-t border-garis pt-4">
            <Link href="/login" className="tautan-garis text-sm text-aksen hover:text-yellow-300">
              Sudah punya akun? Masuk
            </Link>
          </div>
        </aside>

        <section className="p-6 sm:p-9">
          <h1 className="font-judul text-3xl font-extrabold tracking-tight text-tinta">Daftar warung</h1>
          <p className="mt-3 flex items-center gap-2.5 rounded-xl border border-aksen/35 bg-aksen-muda p-3 text-sm font-semibold text-aksen">
            <IkonPeringatan className="size-4 shrink-0" />
            <span>Versi demo lomba. Jangan masukkan data asli.</span>
          </p>
          <form onSubmit={daftar} noValidate aria-busy={memproses} className="mt-5">
            <fieldset disabled={memproses} className="space-y-3.5 text-sm font-bold text-tinta">
              <label className="block">Nama warung<input name="nama_warung" required className="kolom mt-1.5" /></label>
              {wilayah ? (
                <label className="block">Wilayah
                  <select name="wilayah_id" required defaultValue="" className="kolom mt-1.5">
                    <option value="">{wilayah.length ? "Pilih wilayah" : "Belum ada wilayah"}</option>
                    {wilayah.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
                  </select>
                </label>
              ) : <StatusData error={error} cobaLagi={muatUlang} memuat="Memuat pilihan wilayah…" />}
              <label className="block">Alamat<textarea name="alamat" required rows={2} className="kolom mt-1.5 py-2.5" /></label>
              <label className="block">Email<input name="email" type="email" autoComplete="username" required className="kolom mt-1.5" /></label>
              <div>
                <label htmlFor="password-daftar">Password</label>
                <input id="password-daftar" name="password" type="password" autoComplete="new-password" minLength={8} required aria-describedby="bantuan-password" className="kolom mt-1.5" />
                <p id="bantuan-password" className="mt-1 text-xs font-medium text-redup">Minimal 8 karakter</p>
              </div>
              {pesan && <p role="alert" className="rounded-xl border border-rose-900/70 bg-bahaya-latar p-3 text-bahaya">{pesan}</p>}
              <button type="submit" disabled={!wilayah?.length || memproses} className="tombol-utama min-h-12 w-full">
                {memproses ? "Mendaftarkan…" : "Daftar warung"}
              </button>
            </fieldset>
          </form>
        </section>
      </Muncul>
    </main>
  );
}
