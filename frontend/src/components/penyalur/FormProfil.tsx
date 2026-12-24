"use client";

import { HasilSimpan, input, judulBagian, panel, utama } from "@/components/admin/KontrolForm";
import StatusData from "@/components/admin/StatusData";
import { KonteksSesi } from "@/components/PembatasPeran";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { useSimpan } from "@/hooks/useSimpan";
import { api } from "@/lib/api";
import { bacaProfil, labelVerifikasi } from "@/lib/penyalur";
import type { PenyalurSaya, Wilayah, WilayahLayanan } from "@/lib/types";
import { useContext, useState } from "react";
import KolomProfil from "./KolomProfil";

function FormWilayah({ awal, daftar, perbarui }: {
  awal: WilayahLayanan[]; daftar: Wilayah[]; perbarui: (hasil: WilayahLayanan[]) => void;
}) {
  const [pilihan, aturPilihan] = useState(() => new Set(awal.map(({ wilayah_id }) => wilayah_id)));
  const { simpan, sibuk, hasil } = useSimpan();
  return (
    <section className={panel} aria-labelledby="judul-wilayah">
      <h2 id="judul-wilayah" className={judulBagian}>Wilayah kirim</h2>
      <form className="mt-3" onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const wilayah = daftar.filter(({ id }) => pilihan.has(id)).map(({ id }) => ({ wilayah_id: id, ongkir: Number(form.get(id)) }));
        void simpan(async () => {
          const data = await api<WilayahLayanan[]>("/api/penyalur/saya/wilayah", {
            method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ wilayah }),
          });
          perbarui(data);
        }, "Wilayah kirim diperbarui.");
      }}>
        <fieldset disabled={sibuk} className="space-y-2 text-sm font-semibold">
          {daftar.map(({ id, nama }) => (
            <div key={id} className="grid grid-cols-2 items-center gap-2 rounded-xl bg-latar px-3 py-1">
              <label className="flex min-h-11 cursor-pointer items-center gap-2">
                <input type="checkbox" checked={pilihan.has(id)} onChange={(event) => {
                  const baru = new Set(pilihan);
                  if (event.target.checked) baru.add(id);
                  else baru.delete(id);
                  aturPilihan(baru);
                }} className="size-4 accent-aksen" />{nama}
              </label>
              <label className="text-xs">Ongkir (Rp) <span className="sr-only">{nama}</span>
                <input name={id} type="number" min={0} step={1} required={pilihan.has(id)} disabled={!pilihan.has(id)}
                  defaultValue={awal.find(({ wilayah_id }) => wilayah_id === id)?.ongkir ?? 0} className={`${input} disabled:opacity-50`} />
              </label>
            </div>
          ))}
          <HasilSimpan hasil={hasil} />
          <button className={utama} type="submit">{sibuk ? "Menyimpan…" : "Simpan wilayah"}</button>
        </fieldset>
      </form>
    </section>
  );
}

export default function FormProfil() {
  const sesi = useContext(KonteksSesi);
  const profil = useDataAdmin<PenyalurSaya>("/api/penyalur/saya");
  const layanan = useDataAdmin<WilayahLayanan[]>("/api/penyalur/saya/wilayah");
  const wilayah = useDataAdmin<Wilayah[]>("/api/wilayah");
  const { simpan, sibuk, hasil } = useSimpan();
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      {!profil.data ? <StatusData error={profil.error} cobaLagi={profil.muatUlang} memuat="Memuat profil Agen…" /> : (
        <section className={panel} aria-labelledby="judul-profil">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="judul-profil" className={judulBagian}>Data usaha</h2>
            <span className="rounded-lg bg-aksen-muda px-2 py-1 text-sm font-bold">{labelVerifikasi[profil.data.status]}</span>
          </div>
          {profil.data.alasan_tolak && <p className="mt-3 rounded-xl bg-bahaya-latar p-3 text-sm text-bahaya">Alasan penolakan: {profil.data.alasan_tolak}</p>}
          <p className="my-3 rounded-xl bg-aksen-muda p-3 text-sm text-aksen">Mengubah nama usaha atau NIB akan mengembalikan status ke Menunggu verifikasi.</p>
          <form onSubmit={(event) => {
            event.preventDefault();
            const isi = bacaProfil(new FormData(event.currentTarget));
            void simpan(async () => {
              const data = await api<PenyalurSaya>("/api/penyalur/saya", {
                method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(isi),
              });
              profil.aturData(data);
            }, "Profil Agen diperbarui.");
          }}>
            <fieldset disabled={sibuk} className="space-y-3 text-sm font-semibold">
              <KolomProfil data={profil.data} />
              {sesi && <p className="text-xs text-redup">Email masuk: {sesi.email}</p>}
              <HasilSimpan hasil={hasil} />
              <button className={utama} type="submit">{sibuk ? "Menyimpan…" : "Simpan profil"}</button>
            </fieldset>
          </form>
        </section>
      )}
      {!wilayah.data ? <StatusData error={wilayah.error} cobaLagi={wilayah.muatUlang} memuat="Memuat daftar wilayah…" />
        : !layanan.data ? <StatusData error={layanan.error} cobaLagi={layanan.muatUlang} memuat="Memuat ongkir…" />
          : <FormWilayah awal={layanan.data} daftar={wilayah.data} perbarui={layanan.aturData} />}
    </div>
  );
}
