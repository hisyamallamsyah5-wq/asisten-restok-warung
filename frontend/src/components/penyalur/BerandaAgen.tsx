"use client";

import Link from "next/link";
import { useState } from "react";
import PanggungAdmin from "@/components/admin/PanggungAdmin";
import StatusData from "@/components/admin/StatusData";
import AngkaBergerak from "@/components/tampilan/AngkaBergerak";
import KartuMiring3D from "@/components/tampilan/KartuMiring3D";
import Muncul from "@/components/tampilan/Muncul";
import {
  IkonAgen,
  IkonCentang,
  IkonPanahKanan,
  IkonPeringatan,
  IkonProduk,
} from "@/components/tampilan/Ikon";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { formatRupiah, formatTanggalWIB } from "@/lib/format";
import { labelVerifikasi } from "@/lib/penyalur";
import type {
  HargaPenyalur,
  KatalogBarang,
  PenyalurSaya,
  StatusPenyalur,
  Wilayah,
  WilayahLayanan,
} from "@/lib/types";

const BATAS_HARGA_LAMA_HARI = 14;
const MS_PER_HARI = 86_400_000;

function profilLengkap(profil: PenyalurSaya): boolean {
  return Boolean(
    profil.nama.trim() &&
      profil.nib.trim() &&
      profil.telepon.trim() &&
      profil.email.trim() &&
      profil.alamat.trim(),
  );
}

function selisihHari(iso: string, sekarangMs: number): number {
  const waktu = Date.parse(iso);
  if (Number.isNaN(waktu)) return 0;
  return Math.max(0, Math.floor((sekarangMs - waktu) / MS_PER_HARI));
}

const GAYA_STATUS: Record<
  StatusPenyalur,
  { lencana: string; ringkasan: string; bingkai: string }
> = {
  terverifikasi: {
    lencana: "bg-sukses/15 text-sukses border border-sukses/35",
    ringkasan: "Usaha sudah diverifikasi. Harga dan ongkir Anda tampil di perbandingan Asisten warung.",
    bingkai: "border-sukses/35",
  },
  menunggu: {
    lencana: "bg-aksen-muda text-aksen border border-aksen/40",
    ringkasan: "Menunggu verifikasi pengelola. Sambil menunggu, Anda sudah bisa melengkapi wilayah dan daftar harga.",
    bingkai: "border-aksen/45",
  },
  ditolak: {
    lencana: "bg-bahaya-latar text-bahaya border border-bahaya/40",
    ringkasan: "Verifikasi ditolak. Perbaiki data usaha di halaman Profil agar diajukan ulang.",
    bingkai: "border-bahaya/45",
  },
};

export default function BerandaAgen({ sekarangMs }: { sekarangMs?: number }) {
  const [waktuSekarang] = useState(() => sekarangMs ?? Date.now());
  const profil = useDataAdmin<PenyalurSaya>("/api/penyalur/saya");
  const layanan = useDataAdmin<WilayahLayanan[]>("/api/penyalur/saya/wilayah");
  const harga = useDataAdmin<HargaPenyalur[]>("/api/penyalur/saya/harga");
  const katalog = useDataAdmin<KatalogBarang[]>("/api/katalog");
  const wilayah = useDataAdmin<Wilayah[]>("/api/wilayah");

  const gagal = profil.error || layanan.error || harga.error;
  const siap = Boolean(profil.data && layanan.data && harga.data);

  function muatSemua() {
    if (!profil.data) profil.muatUlang();
    if (!layanan.data) layanan.muatUlang();
    if (!harga.data) harga.muatUlang();
    if (!katalog.data) katalog.muatUlang();
    if (!wilayah.data) wilayah.muatUlang();
  }

  const acuanWaktu = sekarangMs ?? waktuSekarang;
  const katalogAktif = katalog.data?.filter((item) => item.aktif) ?? [];
  const jumlahHarga = harga.data?.length ?? 0;
  const jumlahWilayah = layanan.data?.length ?? 0;

  const langkah = profil.data && layanan.data && harga.data
    ? [
        {
          id: "profil",
          judul: "Lengkapi profil usaha",
          keterangan: profilLengkap(profil.data)
            ? "Nama usaha, NIB, kontak, dan alamat sudah terisi."
            : "Isi nama usaha, NIB, telepon, email, dan alamat lengkap.",
          selesai: profilLengkap(profil.data) && profil.data.status !== "ditolak",
          href: "/agen/profil",
          labelTautan: profil.data.status === "ditolak" ? "Perbaiki profil" : "Buka profil",
        },
        {
          id: "wilayah",
          judul: "Atur wilayah kirim dan ongkir",
          keterangan: jumlahWilayah > 0
            ? `${jumlahWilayah} wilayah layanan sudah aktif.`
            : "Pilih minimal satu wilayah kirim beserta ongkirnya.",
          selesai: jumlahWilayah > 0,
          href: "/agen/profil",
          labelTautan: "Atur wilayah",
        },
        {
          id: "harga",
          judul: "Isi harga barang katalog",
          keterangan: jumlahHarga > 0
            ? `${jumlahHarga} barang sudah memiliki harga penawaran.`
            : "Tambahkan harga manual atau unggah file Excel.",
          selesai: jumlahHarga > 0,
          href: "/agen/harga",
          labelTautan: "Isi harga",
        },
      ]
    : [];

  const langkahBelum = langkah.filter((item) => !item.selesai);

  const hargaLama = (harga.data ?? [])
    .map((item) => ({ ...item, umurHari: selisihHari(item.diperbarui_pada, acuanWaktu) }))
    .filter((item) => item.umurHari >= BATAS_HARGA_LAMA_HARI)
    .sort((a, b) => b.umurHari - a.umurHari);

  const ongkirTerendah = layanan.data && layanan.data.length > 0
    ? Math.min(...layanan.data.map((item) => item.ongkir))
    : null;

  return (
    <main className="space-y-6">
      <PanggungAdmin
        labelAtas={profil.data?.nama}
        judul="Beranda Agen"
        deskripsi="Pantau status verifikasi, kelengkapan penyiapan akun, wilayah kirim, dan kesegaran daftar harga usaha."
        aksi={
          <>
            <Link href="/agen/harga" className="tombol-utama">
              <IkonProduk className="size-4" />
              Kelola harga
            </Link>
            <Link href="/agen/profil" className="tombol-kedua">
              <IkonAgen className="size-4 text-aksen" />
              Atur profil & wilayah
            </Link>
          </>
        }
      />

      {!siap ? (
        <StatusData error={gagal} cobaLagi={muatSemua} memuat="Memuat ringkasan Agen…" />
      ) : (
        <>
          {/* Baris KPI utama */}
          <Muncul as="dl" daftar className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
            {/* Kartu 1: Status verifikasi */}
            <KartuMiring3D className="sm:col-span-2 lg:col-span-6">
              <Muncul
                as="div"
                anak
                gaya="naik"
                className={`kartu flex h-full flex-col justify-between p-6 text-tinta ${GAYA_STATUS[profil.data!.status].bingkai}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-sm font-bold text-redup">Status verifikasi</dt>
                  <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${GAYA_STATUS[profil.data!.status].lencana}`}>
                    {labelVerifikasi[profil.data!.status]}
                  </span>
                </div>
                <dd className="mt-3 font-judul text-2xl font-extrabold text-tinta sm:text-3xl">
                  {labelVerifikasi[profil.data!.status]}
                </dd>
                <p className="mt-2 text-xs leading-relaxed text-redup">
                  {GAYA_STATUS[profil.data!.status].ringkasan}
                </p>
                {profil.data!.alasan_tolak && (
                  <p role="alert" className="mt-3 rounded-xl border border-bahaya/40 bg-bahaya-latar p-3 text-xs font-semibold text-bahaya">
                    Alasan penolakan: {profil.data!.alasan_tolak}
                  </p>
                )}
              </Muncul>
            </KartuMiring3D>

            {/* Kartu 2: Jumlah barang yang sudah ada harganya */}
            <KartuMiring3D className="lg:col-span-3">
              <Muncul
                as="div"
                anak
                gaya="naik"
                className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-aksen p-6 text-di-aksen"
              >
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-sm font-extrabold text-di-aksen/80">Barang berharga</dt>
                  <span aria-hidden="true" className="grid size-8 place-items-center rounded-xl bg-di-aksen/12 text-di-aksen">
                    <IkonProduk className="size-4" />
                  </span>
                </div>
                <dd className="mt-3 font-judul text-4xl font-extrabold text-di-aksen tabular-nums">
                  <AngkaBergerak nilai={jumlahHarga} />
                </dd>
                <p className="mt-3 border-t border-di-aksen/15 pt-2.5 text-xs font-bold text-di-aksen/80 tabular-nums">
                  {katalogAktif.length > 0
                    ? `Dari ${katalogAktif.length} barang katalog aktif`
                    : "Daftar harga penawaran aktif"}
                </p>
              </Muncul>
            </KartuMiring3D>

            {/* Kartu 3: Jumlah wilayah kirim */}
            <KartuMiring3D className="lg:col-span-3">
              <Muncul
                as="div"
                anak
                gaya="naik"
                className="kartu flex h-full flex-col justify-between p-6 text-tinta"
              >
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-sm font-bold text-redup">Wilayah kirim</dt>
                  <span aria-hidden="true" className="grid size-8 place-items-center rounded-xl bg-halus text-aksen">
                    <IkonAgen className="size-4" />
                  </span>
                </div>
                <dd className="mt-3 font-judul text-4xl font-extrabold text-tinta tabular-nums">
                  <AngkaBergerak nilai={jumlahWilayah} />
                </dd>
                <p className="mt-3 text-xs font-medium text-redup tabular-nums">
                  {ongkirTerendah !== null
                    ? `Ongkir mulai ${formatRupiah(ongkirTerendah)}${wilayah.data ? ` · dari ${wilayah.data.length} wilayah` : ""}`
                    : "Belum ada wilayah layanan"}
                </p>
              </Muncul>
            </KartuMiring3D>
          </Muncul>

          {/* Area bawah: Langkah belum lengkap + Harga lama tidak diperbarui */}
          <div className="grid items-start gap-5 lg:grid-cols-2">
            {/* Langkah penyiapan akun */}
            <Muncul as="section" gaya="naik" aria-labelledby="judul-langkah-agen" className="kartu overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-garis bg-halus/50 px-5 py-4 sm:px-6">
                <div>
                  <h2 id="judul-langkah-agen" className="font-judul text-lg font-extrabold text-tinta">
                    Langkah yang belum lengkap
                  </h2>
                  <p className="text-xs text-redup">
                    {langkahBelum.length === 0
                      ? "Semua penyiapan dasar sudah lengkap."
                      : `${langkahBelum.length} dari ${langkah.length} langkah perlu diselesaikan.`}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums ${
                    langkahBelum.length === 0 ? "bg-sukses/15 text-sukses" : "bg-aksen-muda text-aksen"
                  }`}
                >
                  {langkah.length - langkahBelum.length}/{langkah.length}
                </span>
              </div>

              <div className="p-5 sm:p-6">
                <ul className="space-y-3">
                  {langkah.map((item) => (
                    <li
                      key={item.id}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${
                        item.selesai
                          ? "border-garis bg-latar/60"
                          : "border-aksen/45 bg-[#16130b]"
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-extrabold ${
                            item.selesai
                              ? "bg-sukses text-latar"
                              : "bg-aksen text-di-aksen"
                          }`}
                        >
                          {item.selesai ? <IkonCentang className="size-3.5" /> : "!"}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-tinta">{item.judul}</p>
                          <p className="mt-0.5 text-xs text-redup">{item.keterangan}</p>
                        </div>
                      </div>
                      {!item.selesai && (
                        <Link
                          href={item.href}
                          className="tombol-kedua min-h-9 shrink-0 px-3 text-xs text-aksen"
                        >
                          {item.labelTautan}
                          <IkonPanahKanan className="size-3.5" />
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </Muncul>

            {/* Harga yang sudah lama tidak diperbarui */}
            <Muncul as="section" gaya="naik" tunda={0.05} aria-labelledby="judul-harga-lama" className="kartu overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-garis bg-halus/50 px-5 py-4 sm:px-6">
                <div>
                  <h2 id="judul-harga-lama" className="font-judul text-lg font-extrabold text-tinta">
                    Harga lama tidak diperbarui
                  </h2>
                  <p className="text-xs text-redup">
                    Barang yang belum diperbarui selama {BATAS_HARGA_LAMA_HARI} hari atau lebih.
                  </p>
                </div>
                <Link href="/agen/harga" className="tautan-garis text-xs font-bold text-aksen">
                  Perbarui harga
                  <IkonPanahKanan className="size-3.5" />
                </Link>
              </div>

              <div className="p-5 sm:p-6">
                {jumlahHarga === 0 ? (
                  <div className="rounded-xl border border-dashed border-garis bg-latar p-5 text-sm text-redup">
                    <p>Belum ada harga barang yang tercatat.</p>
                    <Link href="/agen/harga" className="tombol-utama mt-3 text-xs">
                      Tambah harga pertama
                    </Link>
                  </div>
                ) : hargaLama.length === 0 ? (
                  <div className="flex items-start gap-3 rounded-xl border border-sukses/30 bg-latar p-4 text-sm">
                    <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-sukses/15 text-sukses">
                      <IkonCentang className="size-4" />
                    </span>
                    <div>
                      <p className="font-bold text-tinta">Semua harga masih segar</p>
                      <p className="mt-0.5 text-xs text-redup">
                        Seluruh {jumlahHarga} barang diperbarui dalam {BATAS_HARGA_LAMA_HARI} hari terakhir.
                      </p>
                    </div>
                  </div>
                ) : (
                  <ul className="divide-y divide-garis">
                    {hargaLama.map((item) => (
                      <li key={item.katalog_id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold text-tinta wrap-anywhere">{item.nama}</p>
                            <span className="inline-flex items-center gap-1 rounded-md bg-aksen-muda px-2 py-0.5 text-[11px] font-bold text-aksen tabular-nums">
                              <IkonPeringatan className="size-3" />
                              {item.umurHari} hari lalu
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-redup tabular-nums">
                            {formatRupiah(item.harga)}/{item.satuan} · Terakhir {formatTanggalWIB(item.diperbarui_pada)} WIB
                          </p>
                        </div>
                        <Link
                          href="/agen/harga"
                          className="tombol-kedua min-h-9 shrink-0 px-3 text-xs"
                        >
                          Perbarui
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Muncul>
          </div>
        </>
      )}
    </main>
  );
}
