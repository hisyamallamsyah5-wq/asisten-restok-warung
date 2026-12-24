"use client";

import { useRef, useState } from "react";
import { HasilSimpan, input, judulBagian, panel, sekunder, utama } from "@/components/admin/KontrolForm";
import { useSimpan } from "@/hooks/useSimpan";
import { api, apiBerkas } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import type { KatalogBarang, Unggahan, PemetaanKolom } from "@/lib/types";

const status = { cocok: "Cocok", perlu_dicek: "Perlu dicek", salah: "Salah" };
const alamat = "/api/penyalur/saya/unggahan";

async function unduh() {
  const berkas = await apiBerkas("/api/penyalur/saya/template");
  const tautan = document.createElement("a");
  tautan.href = URL.createObjectURL(berkas);
  tautan.download = "template-harga.xlsx";
  tautan.click();
  setTimeout(() => URL.revokeObjectURL(tautan.href), 1000);
}

export default function UnggahHarga({ katalog, setelahSimpan }: {
  katalog: KatalogBarang[];
  setelahSimpan: () => void;
}) {
  const [unggahan, aturUnggahan] = useState<Unggahan | null>(null);
  const kolomBerkas = useRef<HTMLInputElement>(null);
  const { simpan, sibuk, hasil, bersihkan } = useSimpan();
  const [jumlah, aturJumlah] = useState<number | null>(null);
  const [pilihan, aturPilihan] = useState<Record<number, string>>({});
  const [pemetaan, aturPemetaan] = useState<PemetaanKolom | null>(null);

  function terima(data: Unggahan) {
    aturUnggahan(data);
    aturPilihan({});
    aturPemetaan(data.pemetaan ?? { baris_judul: 0, nama_barang: 0, harga: 1, satuan: null, minimal_order: null });
  }

  function kosongkan() {
    aturUnggahan(null);
    aturJumlah(null);
    aturPilihan({});
    bersihkan();
  }

  return (
    <section className={panel + " space-y-4"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={judulBagian}>Unggah harga Excel</h2>
        <button type="button" className={sekunder} disabled={sibuk} onClick={() => simpan(unduh)}>Unduh template</button>
      </div>
      <form onSubmit={(event) => {
        event.preventDefault();
        const berkas = kolomBerkas.current?.files?.[0];
        kosongkan();
        void simpan(async () => {
          if (!(berkas instanceof File) || !berkas.name.toLowerCase().endsWith(".xlsx")) throw new Error("Pilih berkas .xlsx.");
          if (berkas.size > 1048576) throw new Error("Ukuran berkas maksimal 1 MB.");
          const body = new FormData();
          body.set("berkas", berkas);
          const data = await api<Unggahan>(alamat, { method: "POST", body });
          terima(data);
        });
      }}>
        <fieldset disabled={sibuk} className="flex flex-wrap items-end gap-3">
          <label className="min-w-0 grow text-sm font-semibold">Berkas Excel
            <input ref={kolomBerkas} name="berkas" type="file" accept=".xlsx" aria-required="true" className={input + " py-2"} onChange={kosongkan} />
          </label>
          <button type="submit" className={utama}>Unggah</button>
        </fieldset>
        <p className="mt-2 text-xs text-redup">Pakai Excel milik Agen sendiri. Template opsional. Maksimal 1 MB, 200 baris data dan 20 kolom. Judul pada 10 baris pertama.</p>
        {process.env.NEXT_PUBLIC_PAKAI_MOCK === "1" && <p className="mt-2 text-xs text-redup">Mode demo: pengenalan kolom dan barang memakai simulasi Asisten.</p>}
      </form>
      {unggahan && (
        <div className="space-y-3">
          <h3 className="font-bold wrap-anywhere">Pratinjau {unggahan.nama_berkas}</h3>
          {pemetaan && unggahan.contoh && <fieldset disabled={sibuk || jumlah !== null} className="space-y-3">
            <legend className="font-semibold">Periksa kolom Excel</legend>
            <p className="text-sm text-redup">{unggahan.pemetaan ? "Kolom dikenali. Pastikan kolom harga sudah benar." : "Kolom belum dikenali. Pilih baris judul dan kolom secara manual."}</p>
            <div className="overflow-x-auto"><table className="w-full text-left text-xs"><caption>Contoh isi Excel</caption>
              <tbody>{unggahan.contoh.map((row, r) => <tr key={r}><th className="p-2">Baris {r + 1}</th>{row.map((isi, c) => <td key={c} className="max-w-48 truncate p-2">{isi || "—"}</td>)}</tr>)}</tbody>
            </table></div>
            <label className="block text-sm">Baris judul<select className={input} value={pemetaan.baris_judul}
              onChange={(e) => aturPemetaan({ ...pemetaan, baris_judul: Number(e.target.value) })}>
              {unggahan.contoh.map((_, i) => <option key={i} value={i}>Baris {i + 1}</option>)}
            </select></label>
            <div className="grid gap-3 sm:grid-cols-2">
              {(["nama_barang", "harga", "satuan", "minimal_order"] as const).map((nama) => <label key={nama} className="text-sm">
                {{ nama_barang: "Kolom nama barang", harga: "Kolom harga", satuan: "Kolom satuan", minimal_order: "Kolom minimal order" }[nama]}
                <select className={input} value={pemetaan[nama] ?? ""} onChange={(e) => aturPemetaan({ ...pemetaan, [nama]: e.target.value === "" ? null : Number(e.target.value) })}>
                  {(nama === "satuan" || nama === "minimal_order") && <option value="">Tidak ada</option>}
                  {Array.from({ length: Math.max(...unggahan.contoh.map((row) => row.length)) }, (_, c) =>
                    <option key={c} value={c}>Kolom {c + 1}: {unggahan.contoh[pemetaan.baris_judul]?.[c] || "Tanpa judul"}</option>)}
                </select>
              </label>)}
            </div>
            <button type="button" className={sekunder} onClick={() => simpan(async () => {
              terima(await api<Unggahan>(`${alamat}/${encodeURIComponent(unggahan.id)}/kolom`, {
                method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pemetaan),
              }));
            })}>Terapkan kolom</button>
            <p className="text-xs text-redup">Setelah mengganti kolom, tekan Terapkan kolom untuk memperbarui pratinjau.</p>
          </fieldset>}
          <p className="text-sm text-redup">Periksa pilihan barang. Baris yang dilewati atau salah tidak disimpan.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-redup"><tr>
                {["Baris", "Nama asli", "Barang katalog", "Satuan", "Harga", "Minimal", "Status"].map((nama) =>
                  <th key={nama} scope="col" className="px-2 py-2">{nama}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-garis">
                {unggahan.baris.map((item) => (
                  <tr key={item.nomor}>
                    <td className="px-2">{item.nomor}</td>
                    <th scope="row" className="px-2 py-3 font-semibold">{item.nama_asli}</th>
                    <td className="min-w-48 px-2">
                      <select aria-label={"Barang baris " + item.nomor} className={input}
                        disabled={sibuk || item.status === "salah" || jumlah !== null}
                        value={pilihan[item.nomor] ?? item.katalog_id ?? ""}
                        onChange={(event) => { aturPilihan({ ...pilihan, [item.nomor]: event.target.value }); bersihkan(); }}>
                        <option value="">Lewati</option>
                        {katalog.filter((barang) => barang.aktif && (item.satuan_asli === null || barang.satuan.trim().toLowerCase() === item.satuan_asli.trim().toLowerCase())).map((barang) =>
                          <option key={barang.id} value={barang.id}>{barang.nama}</option>)}
                      </select>
                    </td>
                    <td className="px-2">{item.satuan_asli ?? "Periksa satuan katalog"}</td>
                    <td className="px-2 tabular-nums">{item.harga === null ? "—" : formatRupiah(item.harga)}</td>
                    <td className="px-2">{item.minimal_order ?? "—"}</td>
                    <td className={item.status === "salah" ? "px-2 text-bahaya" : "px-2 text-aksen"}>
                      {status[item.status]}{item.pesan && <p className="text-xs">{item.pesan}</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {jumlah !== null ? <p role="status" className="text-aksen">{jumlah} harga tersimpan.</p> :
            <button type="button" className={utama} disabled={sibuk || !unggahan.pemetaan || JSON.stringify(pemetaan) !== JSON.stringify(unggahan.pemetaan)} onClick={() => simpan(async () => {
              const baris = unggahan.baris.map((item) => ({
                nomor: item.nomor,
                katalog_id: item.status === "salah" ? null : (pilihan[item.nomor] ?? item.katalog_id) || null,
              }));
              if (!baris.some((item) => item.katalog_id)) throw new Error("Pilih minimal satu barang katalog.");
              const data = await api<{ tersimpan: number }>(`${alamat}/${encodeURIComponent(unggahan.id)}/simpan`, {
                method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ baris }),
              });
              aturJumlah(data.tersimpan);
              setelahSimpan();
            })}>Simpan</button>}
        </div>
      )}
      <HasilSimpan hasil={hasil} />
    </section>
  );
}
