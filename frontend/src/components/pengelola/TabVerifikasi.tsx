import GambarProduk from "@/components/tampilan/GambarProduk";
import { useState } from "react";
import { HasilSimpan, input, judulBagian, panel, sekunder, utama } from "@/components/admin/KontrolForm";
import StatusData from "@/components/admin/StatusData";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import { useSimpan } from "@/hooks/useSimpan";
import { api } from "@/lib/api";
import { formatRupiah, formatTanggalWIB } from "@/lib/format";
import { labelVerifikasi } from "@/lib/penyalur";
import type { HargaPenyalur, PenyalurSaya } from "@/lib/types";

function RincianAgen({ agen, perbarui }: { agen: PenyalurSaya; perbarui: (data: PenyalurSaya) => void }) {
  const harga = useDataAdmin<HargaPenyalur[]>(`/api/pengelola/penyalur/${encodeURIComponent(agen.id)}/harga`);
  const { simpan, sibuk, hasil, bersihkan } = useSimpan();
  const [menolak, aturMenolak] = useState(false);

  function putuskan(alasan?: string) {
    void simpan(async () => {
      if (alasan !== undefined && !alasan.trim()) throw new Error("Alasan penolakan wajib diisi.");
      const data = await api<PenyalurSaya>(`/api/pengelola/penyalur/${encodeURIComponent(agen.id)}/verifikasi`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(alasan === undefined ? { disetujui: true } : { disetujui: false, alasan: alasan.trim() }),
      });
      perbarui(data);
      aturMenolak(false);
    }, alasan === undefined ? "Agen disetujui." : "Penolakan tersimpan.");
  }

  return (
    <section className={panel + " space-y-4"}>
      <h2 className={judulBagian + " wrap-anywhere"}>{agen.nama}</h2>
      <dl className="grid gap-3 text-sm wrap-anywhere sm:grid-cols-2">
        {[
          ["NIB", agen.nib], ["Telepon", agen.telepon], ["Email", agen.email],
          ["Tanggal daftar", formatTanggalWIB(agen.dibuat_pada) + " WIB"], ["Alamat", agen.alamat],
        ].map(([label, nilai]) => (
          <div key={label}><dt className="text-redup">{label}</dt><dd className="mt-1 font-semibold">{nilai}</dd></div>
        ))}
      </dl>
      <h3 className="border-t border-garis pt-4 font-bold">Harga barang</h3>
      {!harga.data ? <StatusData error={harga.error} cobaLagi={harga.muatUlang} memuat="Memuat harga Agen…" /> :
        harga.data.length ? <ul className="divide-y divide-garis">
          {harga.data.map((item) => (
            <li key={item.katalog_id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span className="flex items-center gap-2 wrap-anywhere"><GambarProduk nama={item.nama} kategori="" ukuran={36} className="rounded-lg" />{item.nama}</span>
              <span className="tabular-nums">{formatRupiah(item.harga)}/{item.satuan} · Min. {item.minimal_order} {item.satuan}</span>
            </li>
          ))}
        </ul> : <p className="text-sm text-redup">Agen belum mengisi harga.</p>}
      {agen.alasan_tolak && <div className="rounded-xl bg-bahaya-latar p-3 text-sm text-bahaya">
        <p className="font-bold">Alasan penolakan</p><p className="wrap-anywhere">{agen.alasan_tolak}</p>
      </div>}
      <HasilSimpan hasil={hasil} />
      {agen.status === "menunggu" && (menolak ? (
        <form className="space-y-3" onSubmit={(event) => {
          event.preventDefault();
          putuskan(String(new FormData(event.currentTarget).get("alasan") ?? ""));
        }}>
          <label className="block text-sm font-bold">Alasan penolakan
            <textarea rows={3} name="alasan" required className={input + " py-2"} disabled={sibuk} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button className="tombol-bahaya" disabled={sibuk} type="submit">Kirim penolakan</button>
            <button className={sekunder} disabled={sibuk} type="button" onClick={() => { aturMenolak(false); bersihkan(); }}>Batal</button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button className={utama} type="button" disabled={sibuk} onClick={() => putuskan()}>Setujui</button>
          <button className="tombol-bahaya" type="button" disabled={sibuk} onClick={() => { aturMenolak(true); bersihkan(); }}>Tolak</button>
        </div>
      ))}
    </section>
  );
}

export default function TabVerifikasi() {
  const daftar = useDataAdmin<PenyalurSaya[]>("/api/pengelola/penyalur");
  const [id, aturId] = useState<string | null>(null);
  if (!daftar.data) return <StatusData error={daftar.error} cobaLagi={daftar.muatUlang} memuat="Memuat daftar Agen…" />;
  const pilihan = daftar.data.find((item) => item.id === id) ?? daftar.data[0];
  if (!pilihan) return <p className={panel}>Belum ada Agen yang terdaftar.</p>;
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <section className={panel}>
        <h2 className={judulBagian}>Daftar Agen</h2>
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-2 lg:block lg:space-y-1">
          {daftar.data.map((item) => (
            <li key={item.id} className="min-w-40 shrink-0 lg:min-w-0">
              <button type="button" aria-pressed={item.id === pilihan.id} onClick={() => aturId(item.id)}
                className="w-full cursor-pointer rounded-xl border border-transparent p-3 text-left focus-visible:outline-2 focus-visible:outline-aksen hover:bg-halus aria-pressed:border-aksen aria-pressed:bg-aksen-muda">
                <span className="block font-bold wrap-anywhere">{item.nama}</span>
                <span className={item.status === "menunggu" ? "text-xs text-aksen" : "text-xs text-redup"}>{labelVerifikasi[item.status]}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <RincianAgen key={pilihan.id} agen={pilihan} perbarui={(data) => {
        daftar.aturData((lama) => lama?.map((item) => item.id === data.id ? data : item) ?? []);
      }} />
    </div>
  );
}
