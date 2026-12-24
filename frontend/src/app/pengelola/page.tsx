"use client";

import { useState } from "react";
import { JudulHalaman } from "@/components/admin/KontrolForm";
import TabVerifikasi from "@/components/pengelola/TabVerifikasi";
import TabKatalog from "@/components/pengelola/TabKatalog";

export default function PengelolaPage() {
  const [tab, aturTab] = useState("Verifikasi Agen");
  return (
    <main className="space-y-5">
      <JudulHalaman judul="Pengelola" deskripsi="Periksa data usaha Agen dan kelola katalog barang bersama." />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Menu pengelola">
        {["Verifikasi Agen", "Katalog"].map((nama) => (
          <button key={nama} type="button" aria-pressed={tab === nama} onClick={() => aturTab(nama)}
            className={tab === nama ? "tombol-utama" : "tombol-kedua"}>
            {nama}
          </button>
        ))}
      </div>
      {tab === "Verifikasi Agen" ? <TabVerifikasi /> : <TabKatalog />}
    </main>
  );
}
