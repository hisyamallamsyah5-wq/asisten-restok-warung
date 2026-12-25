"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { IkonAsisten, IkonCentang, IkonPutar, IkonUlang } from "@/components/tampilan/Ikon";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";
import { formatRupiah } from "@/lib/format";

type BarangRak = {
  id: string;
  nama: string;
  singkat: string;
  satuan: string;
  hargaJual: number;
  hargaAgenA: number;
  hargaAgenB: number;
  stokAwal: number;
  warnaAtas: string;
  warnaKiri: string;
  warnaKanan: string;
  // Koordinat grid 3D di area rak warung (satuan dunia isometrik)
  gx: number;
  gy: number;
};

const DAFTAR_RAK: BarangRak[] = [
  { id: "beras", nama: "Beras 5kg", singkat: "BRS", satuan: "karung", hargaJual: 72000, hargaAgenA: 64000, hargaAgenB: 67000, stokAwal: 4, warnaAtas: "#fff8e7", warnaKiri: "#dfd5bc", warnaKanan: "#b5aa90", gx: 6.4, gy: 1.6 },
  { id: "minyak", nama: "Minyak 2L", singkat: "MYK", satuan: "pouch", hargaJual: 38000, hargaAgenA: 33500, hargaAgenB: 35000, stokAwal: 3, warnaAtas: "#fde047", warnaKiri: "#eab308", warnaKanan: "#a16207", gx: 7.5, gy: 1.6 },
  { id: "gula", nama: "Gula 1kg", singkat: "GLA", satuan: "kg", hargaJual: 18000, hargaAgenA: 15500, hargaAgenB: 16500, stokAwal: 2, warnaAtas: "#f4f4f5", warnaKiri: "#d4d4d8", warnaKanan: "#71717a", gx: 8.6, gy: 1.6 },
  { id: "telur", nama: "Telur 1kg", singkat: "TLR", satuan: "kg", hargaJual: 29000, hargaAgenA: 25500, hargaAgenB: 26500, stokAwal: 4, warnaAtas: "#fed7aa", warnaKiri: "#fb923c", warnaKanan: "#c2410c", gx: 6.4, gy: 2.9 },
  { id: "mi", nama: "Mi Goreng", singkat: "MIE", satuan: "dus", hargaJual: 42000, hargaAgenA: 37000, hargaAgenB: 39000, stokAwal: 5, warnaAtas: "#fecdd3", warnaKiri: "#f43f5e", warnaKanan: "#9f1239", gx: 7.5, gy: 2.9 },
  { id: "kopi", nama: "Kopi Susu", singkat: "KPI", satuan: "renceng", hargaJual: 24000, hargaAgenA: 20500, hargaAgenB: 21500, stokAwal: 3, warnaAtas: "#e7e5e4", warnaKiri: "#a8a29e", warnaKanan: "#57534e", gx: 8.6, gy: 2.9 },
];

const STOK_MAKS = 5;
const ONGKIR_A = 15000;
const ONGKIR_B = 22000;

type Kamera = "semua" | "gudang" | "warung";
type Waktu = "malam" | "pagi";

const PRESET_KAMERA: Record<Kamera, { label: string; zoom: number; offsetX: number; offsetY: number }> = {
  semua: { label: "Ikhtisar 3D", zoom: 1, offsetX: 0, offsetY: 0 },
  gudang: { label: "Gudang Agen", zoom: 1.38, offsetX: 118, offsetY: 42 },
  warung: { label: "Rak Warung", zoom: 1.42, offsetX: -128, offsetY: -36 },
};

type Partikel = { x: number; y: number; z: number; teks: string; lahir: number };

// Mesin gambar isometrik 3D ringan di satu <canvas> (0 DOM bloat, 60fps).
function gambarBalok(
  ctx: CanvasRenderingContext2D,
  proj: (x: number, y: number, z: number) => [number, number],
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
  atas: string,
  kiri: string,
  kanan: string,
  garis = "rgba(10,10,12,0.32)",
) {
  const p000 = proj(x, y, z);
  const p100 = proj(x + dx, y, z);
  const p110 = proj(x + dx, y + dy, z);
  const p010 = proj(x, y + dy, z);
  const p001 = proj(x, y, z + dz);
  const p101 = proj(x + dx, y, z + dz);
  const p111 = proj(x + dx, y + dy, z + dz);
  const p011 = proj(x, y + dy, z + dz);

  // Sisi kiri (y + dy)
  ctx.beginPath();
  ctx.moveTo(p010[0], p010[1]);
  ctx.lineTo(p110[0], p110[1]);
  ctx.lineTo(p111[0], p111[1]);
  ctx.lineTo(p011[0], p011[1]);
  ctx.closePath();
  ctx.fillStyle = kiri;
  ctx.fill();
  ctx.strokeStyle = garis;
  ctx.lineWidth = 0.75;
  ctx.stroke();

  // Sisi kanan (x + dx)
  ctx.beginPath();
  ctx.moveTo(p100[0], p100[1]);
  ctx.lineTo(p110[0], p110[1]);
  ctx.lineTo(p111[0], p111[1]);
  ctx.lineTo(p101[0], p101[1]);
  ctx.closePath();
  ctx.fillStyle = kanan;
  ctx.fill();
  ctx.stroke();

  // Sisi atas (z + dz)
  ctx.beginPath();
  ctx.moveTo(p001[0], p001[1]);
  ctx.lineTo(p101[0], p101[1]);
  ctx.lineTo(p111[0], p111[1]);
  ctx.lineTo(p011[0], p011[1]);
  ctx.closePath();
  ctx.fillStyle = atas;
  ctx.fill();
  ctx.stroke();

  void p000;
}

export default function SimulasiWarung3D() {
  const gerak = useBisaAnimasi();
  const kanvasRef = useRef<HTMLCanvasElement>(null);
  const [stok, aturStok] = useState<Record<string, number>>(() =>
    Object.fromEntries(DAFTAR_RAK.map((b) => [b.id, b.stokAwal])),
  );
  const [omzet, aturOmzet] = useState(0);
  const [terjual, aturTerjual] = useState(0);
  const [terakhir, aturTerakhir] = useState("Ketuk barang di rak warung 3D (atau tombol di bawah) untuk simulasi jualan.");
  const [fase, aturFase] = useState<"jualan" | "banding" | "kirim" | "restok">("jualan");
  const [kamera, aturKamera] = useState<Kamera>("semua");
  const [waktu, aturWaktu] = useState<Waktu>("malam");

  // State animasi di ref agar loop canvas berjalan 60fps tanpa re-render React per frame
  const animRef = useRef({
    trukT: 0, // 0 = di dermaga Gudang Agen, 1 = tiba di depan Warung
    sedangKirim: false,
    pulsaAsisten: 0,
    zoom: 1,
    ox: 0,
    oy: 0,
    partikel: [] as Partikel[],
    hitBox: [] as { id: string; x: number; y: number; r: number }[],
  });

  const stokRef = useRef(stok);
  const faseRef = useRef(fase);
  const kameraRef = useRef(kamera);
  const waktuRef = useRef(waktu);
  useEffect(() => { stokRef.current = stok; }, [stok]);
  useEffect(() => { faseRef.current = fase; }, [fase]);
  useEffect(() => { kameraRef.current = kamera; }, [kamera]);
  useEffect(() => { waktuRef.current = waktu; }, [waktu]);

  const menipis = DAFTAR_RAK.filter((b) => stok[b.id] <= 2);
  const daftarBelanja = DAFTAR_RAK.map((b) => ({
    barang: b,
    kurang: Math.max(0, STOK_MAKS - stok[b.id]),
  })).filter((x) => x.kurang > 0);

  const subtotalA = daftarBelanja.reduce((s, { barang, kurang }) => s + barang.hargaAgenA * kurang, 0);
  const subtotalB = daftarBelanja.reduce((s, { barang, kurang }) => s + barang.hargaAgenB * kurang, 0);
  const totalA = subtotalA > 0 ? subtotalA + ONGKIR_A : 0;
  const totalB = subtotalB > 0 ? subtotalB + ONGKIR_B : 0;
  const hemat = Math.max(0, totalB - totalA);

  const jual = useCallback((barang: BarangRak) => {
    const sisaSekarang = stokRef.current[barang.id];
    if (sisaSekarang <= 0) {
      aturTerakhir(`${barang.nama} habis. Tekan Minta Asisten bandingkan Agen untuk menyiapkan restok.`);
      return;
    }
    const sisa = sisaSekarang - 1;
    aturStok((lama) => ({ ...lama, [barang.id]: sisa }));
    aturOmzet((lama) => lama + barang.hargaJual);
    aturTerjual((lama) => lama + 1);
    animRef.current.partikel.push({
      x: barang.gx + 0.4,
      y: barang.gy + 0.4,
      z: 0.4 + sisa * 0.25,
      teks: `+${formatRupiah(barang.hargaJual)}`,
      lahir: performance.now(),
    });
    aturTerakhir(
      sisa <= 2
        ? `Terjual 1 ${barang.nama} (${formatRupiah(barang.hargaJual)}). Stok tinggal ${sisa}, siap direstok.`
        : `Terjual 1 ${barang.nama} (${formatRupiah(barang.hargaJual)}). Sisa stok ${sisa} ${barang.satuan}.`,
    );
    if (faseRef.current === "restok") aturFase("jualan");
  }, []);

  function setujuiRestok() {
    if (daftarBelanja.length === 0) return;
    if (!gerak) {
      aturFase("restok");
      aturStok(Object.fromEntries(DAFTAR_RAK.map((b) => [b.id, STOK_MAKS])));
      aturTerakhir(`Pesanan ke Agen Maju (${formatRupiah(totalA)}) disetujui. Seluruh rak terisi penuh kembali.`);
      return;
    }
    aturFase("kirim");
    animRef.current.trukT = 0;
    animRef.current.sedangKirim = true;
    aturTerakhir(`Pesanan disetujui (${formatRupiah(totalA)}). Truk Agen Maju berangkat dari gudang ke warung...`);
  }

  function ulangi() {
    aturStok(Object.fromEntries(DAFTAR_RAK.map((b) => [b.id, b.stokAwal])));
    aturOmzet(0);
    aturTerjual(0);
    aturFase("jualan");
    animRef.current.trukT = 0;
    animRef.current.sedangKirim = false;
    animRef.current.partikel = [];
    aturTerakhir("Simulasi dikembalikan ke awal. Ketuk barang di rak 3D untuk mencoba jualan.");
  }

  function gantiKamera() {
    aturKamera((k) => (k === "semua" ? "gudang" : k === "gudang" ? "warung" : "semua"));
  }

  // Loop render 3D isometrik di Canvas
  useEffect(() => {
    const kanvas = kanvasRef.current;
    if (!kanvas) return;
    let konteks: CanvasRenderingContext2D | null = null;
    try {
      konteks = kanvas.getContext("2d");
    } catch {
      return;
    }
    if (!konteks) return;
    const ctx = konteks;

    let frameId = 0;
    let aktif = true;

    const gambar = (sekarang: number) => {
      if (!aktif) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const lebar = kanvas.clientWidth || 640;
      const tinggi = kanvas.clientHeight || 360;
      if (kanvas.width !== Math.round(lebar * dpr) || kanvas.height !== Math.round(tinggi * dpr)) {
        kanvas.width = Math.round(lebar * dpr);
        kanvas.height = Math.round(tinggi * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Interpolasi kamera halus
      const targetKam = PRESET_KAMERA[kameraRef.current];
      const st = animRef.current;
      const laju = gerak ? 0.12 : 1;
      st.zoom += (targetKam.zoom - st.zoom) * laju;
      st.ox += (targetKam.offsetX - st.ox) * laju;
      st.oy += (targetKam.offsetY - st.oy) * laju;

      // Update gerak truk pengiriman saat fase "kirim"
      if (st.sedangKirim) {
        st.trukT = Math.min(1, st.trukT + 0.016);
        if (st.trukT >= 1) {
          st.sedangKirim = false;
          aturFase("restok");
          aturStok(Object.fromEntries(DAFTAR_RAK.map((b) => [b.id, STOK_MAKS])));
          aturTerakhir("Truk Agen Maju tiba di warung. Seluruh rak terisi penuh kembali.");
        }
      } else if (faseRef.current === "jualan" && st.trukT > 0) {
        st.trukT = Math.max(0, st.trukT - 0.025);
      }

      const pagi = waktuRef.current === "pagi";

      // Latar belakang langit / panggung
      const grad = ctx.createLinearGradient(0, 0, 0, tinggi);
      if (pagi) {
        grad.addColorStop(0, "#1d283a");
        grad.addColorStop(1, "#121722");
      } else {
        grad.addColorStop(0, "#0d0d11");
        grad.addColorStop(1, "#09090b");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, lebar, tinggi);

      const skala = Math.min(lebar / 660, tinggi / 360) * 32 * st.zoom;
      const pusatX = lebar * 0.48 + st.ox * (lebar / 660);
      const pusatY = tinggi * 0.25 + st.oy * (tinggi / 360);

      const proj = (x: number, y: number, z: number): [number, number] => [
        pusatX + (x - y) * skala * 0.88,
        pusatY + (x + y) * skala * 0.46 - z * skala * 0.92,
      ];

      // 1. Lantai lahan & jalan aspal penghubung Gudang Agen <-> Warung
      gambarBalok(ctx, proj, -0.5, -0.5, -0.35, 11.2, 6.8, 0.35, pagi ? "#1f2937" : "#15151a", "#0f0f13", "#0b0b0e");

      // Lahan hijau di tepi kawasan gudang (referensi foto 1)
      gambarBalok(ctx, proj, -0.2, 4.3, 0, 3.8, 1.7, 0.08, pagi ? "#2f5e3e" : "#1a3324", "#14261b", "#0f1d14");
      gambarBalok(ctx, proj, 6.2, 4.5, 0, 4.0, 1.4, 0.08, pagi ? "#2f5e3e" : "#1a3324", "#14261b", "#0f1d14");

      // Jalan aspal utama dari dermaga Agen (x=3.5..5.6) ke depan Warung (y=3.6..5.0)
      gambarBalok(ctx, proj, 3.8, -0.2, 0.01, 1.9, 6.2, 0.03, pagi ? "#2c323d" : "#1d1e24", "#18181c", "#141418", "transparent");
      gambarBalok(ctx, proj, -0.3, 3.5, 0.01, 10.6, 1.0, 0.03, pagi ? "#2c323d" : "#1d1e24", "#18181c", "#141418", "transparent");

      // Marka jalan putus-putus & zebra cross (referensi foto 1)
      ctx.strokeStyle = pagi ? "rgba(255,248,231,0.45)" : "rgba(250,204,21,0.38)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 6]);
      const m1 = proj(0.4, 4.0, 0.05);
      const m2 = proj(9.6, 4.0, 0.05);
      ctx.beginPath();
      ctx.moveTo(m1[0], m1[1]);
      ctx.lineTo(m2[0], m2[1]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Zebra cross di simpang gudang
      for (let i = 0; i < 4; i++) {
        const zA = proj(4.15 + i * 0.35, 3.55, 0.06);
        const zB = proj(4.15 + i * 0.35, 4.35, 0.06);
        ctx.strokeStyle = "rgba(255,248,231,0.4)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(zA[0], zA[1]);
        ctx.lineTo(zB[0], zB[1]);
        ctx.stroke();
      }

      // 2. GUDANG DISTRIBUTOR SEMBAKO / AGEN MAJU (kiri, referensi foto 1 & 2)
      // Dinding utama gudang
      gambarBalok(ctx, proj, 0.0, 0.0, 0, 3.4, 3.1, 1.95, "#cbd5e1", "#e2e8f0", "#94a3b8");
      // Atap industri biru-slate bertingkat dengan ventilasi (referensi foto 1)
      gambarBalok(ctx, proj, -0.08, -0.08, 1.95, 3.56, 3.26, 0.22, "#2563eb", "#1d4ed8", "#1e3a8a");
      gambarBalok(ctx, proj, 0.6, 0.6, 2.17, 1.8, 1.6, 0.18, "#60a5fa", "#3b82f6", "#1d4ed8");
      // Kanopi dermaga bongkar muat (loading bay)
      gambarBalok(ctx, proj, 3.35, 0.4, 1.25, 0.75, 2.1, 0.1, "#3b82f6", "#1d4ed8", "#1e3a8a");

      // Rak palet sembako terbuka di sisi depan gudang (referensi foto 2: karung beras, minyak kuning, kardus)
      // Palet kayu + tumpukan karung beras putih
      gambarBalok(ctx, proj, 0.3, 2.85, 0.04, 0.9, 0.5, 0.12, "#b45309", "#92400e", "#78350f");
      gambarBalok(ctx, proj, 0.35, 2.9, 0.16, 0.8, 0.42, 0.55, "#fff8e7", "#e7e0cc", "#c7bea8");
      // Palet minyak goreng kuning
      gambarBalok(ctx, proj, 1.35, 2.85, 0.04, 0.85, 0.5, 0.12, "#b45309", "#92400e", "#78350f");
      gambarBalok(ctx, proj, 1.4, 2.9, 0.16, 0.75, 0.42, 0.48, "#facc15", "#eab308", "#a16207");
      // Palet kardus mi / telur
      gambarBalok(ctx, proj, 2.35, 2.85, 0.04, 0.85, 0.5, 0.12, "#b45309", "#92400e", "#78350f");
      gambarBalok(ctx, proj, 2.4, 2.9, 0.16, 0.75, 0.42, 0.62, "#d97706", "#b45309", "#78350f");

      // Papan nama gudang Agen Maju
      const papanGudang = proj(1.7, 0.0, 2.65);
      ctx.fillStyle = "#0b0b0c";
      ctx.fillRect(papanGudang[0] - 58, papanGudang[1] - 13, 116, 20);
      ctx.strokeStyle = "#3b82f6";
      ctx.lineWidth = 1;
      ctx.strokeRect(papanGudang[0] - 58, papanGudang[1] - 13, 116, 20);
      ctx.fillStyle = "#f4f4f5";
      ctx.font = "700 10px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("GUDANG AGEN MAJU", papanGudang[0], papanGudang[1] + 0.5);

      // Pos satpam kecil di gerbang gudang (referensi foto 1)
      gambarBalok(ctx, proj, 2.9, 4.45, 0.08, 0.65, 0.65, 0.65, "#3b82f6", "#e2e8f0", "#94a3b8");

      // 3. SINYAL DATA ASISTEN (garis cahaya kuning antar Gudang <-> Warung saat membandingkan)
      if (faseRef.current === "banding" || faseRef.current === "kirim") {
        st.pulsaAsisten = (sekarang * 0.0012) % 1;
        const awal = proj(3.5, 1.8, 1.4);
        const akhir = proj(6.6, 2.1, 1.4);
        ctx.strokeStyle = "rgba(250,204,21,0.55)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(awal[0], awal[1]);
        ctx.quadraticCurveTo((awal[0] + akhir[0]) / 2, Math.min(awal[1], akhir[1]) - 36, akhir[0], akhir[1]);
        ctx.stroke();
        ctx.setLineDash([]);

        const t = st.pulsaAsisten;
        const cx = (awal[0] + akhir[0]) / 2;
        const cy = Math.min(awal[1], akhir[1]) - 36;
        const px = (1 - t) * (1 - t) * awal[0] + 2 * (1 - t) * t * cx + t * t * akhir[0];
        const py = (1 - t) * (1 - t) * awal[1] + 2 * (1 - t) * t * cy + t * t * akhir[1];
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. TRUK PENGIRIMAN 3D (bergerak mulus dari dermaga gudang ke depan warung)
      const tTruk = st.trukT;
      // Jalur truk: turun dari dermaga (x=4.5, y=1.6 -> y=3.7), lalu belok kanan ke depan warung (x=4.5 -> 7.6)
      let tx = 4.35;
      let ty = 1.5;
      if (tTruk < 0.45) {
        const k = tTruk / 0.45;
        ty = 1.5 + k * 2.2;
      } else {
        const k = (tTruk - 0.45) / 0.55;
        tx = 4.35 + k * 3.15;
        ty = 3.7;
      }
      // Boks kargo truk putih-kuning
      gambarBalok(ctx, proj, tx, ty, 0.16, 1.15, 0.62, 0.72, "#fff8e7", "#e4e4e7", "#a1a1aa");
      // Kabin truk
      gambarBalok(ctx, proj, tx + 1.15, ty + 0.04, 0.16, 0.44, 0.54, 0.54, "#facc15", "#eab308", "#a16207");
      // Sorot lampu depan saat malam & mengirim
      if (!pagi && (st.sedangKirim || tTruk > 0.05)) {
        const lampu = proj(tx + 1.62, ty + 0.3, 0.32);
        const sorot = ctx.createRadialGradient(lampu[0], lampu[1], 1, lampu[0] + 18, lampu[1] + 8, 28);
        sorot.addColorStop(0, "rgba(250,204,21,0.55)");
        sorot.addColorStop(1, "rgba(250,204,21,0)");
        ctx.fillStyle = sorot;
        ctx.beginPath();
        ctx.arc(lampu[0] + 8, lampu[1] + 4, 26, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. WARUNG KELONTONG MODERN + 6 RAK BARANG INTERAKTIF (kanan)
      // Lantai panggung warung
      gambarBalok(ctx, proj, 5.9, 0.7, 0.02, 4.1, 3.0, 0.12, "#232329", "#18181d", "#111115");
      // Dinding belakang warung
      gambarBalok(ctx, proj, 5.9, 0.7, 0.14, 4.1, 0.2, 2.05, "#3f3f46", "#27272e", "#18181d");
      // Atap tenda belang kuning-krem khas warung (4 bilah)
      for (let i = 0; i < 4; i++) {
        const kuning = i % 2 === 0;
        gambarBalok(
          ctx,
          proj,
          5.85 + i * 1.05,
          0.65,
          2.18,
          1.05,
          1.55,
          0.14,
          kuning ? "#facc15" : "#fff8e7",
          kuning ? "#eab308" : "#e6dcc3",
          kuning ? "#a16207" : "#b5aa90",
        );
      }

      // Papan nama Warung
      const papanWarung = proj(8.0, 0.7, 2.75);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(papanWarung[0] - 46, papanWarung[1] - 12, 92, 19);
      ctx.fillStyle = "#0a0a0c";
      ctx.font = "800 10px 'Bricolage Grotesque', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("WARUNG ANDA", papanWarung[0], papanWarung[1] + 1);

      // 6 Tumpukan Barang Interaktif di Rak Warung + pencatatan hit-box klik
      const hitBox: { id: string; x: number; y: number; r: number }[] = [];
      for (const barang of DAFTAR_RAK) {
        const sisa = stokRef.current[barang.id] ?? 0;
        const kritis = sisa <= 2;
        // Palet dasar slot barang
        gambarBalok(
          ctx,
          proj,
          barang.gx,
          barang.gy,
          0.14,
          0.88,
          0.88,
          0.08,
          sisa === 0 ? "#4c1d28" : kritis ? "#42340b" : "#2e2e36",
          "#1f1f25",
          "#17171c",
        );

        // Tumpukan kotak 3D sesuai jumlah stok real-time
        for (let l = 0; l < sisa; l++) {
          gambarBalok(
            ctx,
            proj,
            barang.gx + 0.1,
            barang.gy + 0.1,
            0.22 + l * 0.24,
            0.68,
            0.68,
            0.21,
            barang.warnaAtas,
            barang.warnaKiri,
            barang.warnaKanan,
          );
        }

        const pusatSlot = proj(barang.gx + 0.44, barang.gy + 0.44, 0.35 + sisa * 0.14);
        hitBox.push({ id: barang.id, x: pusatSlot[0], y: pusatSlot[1], r: 26 * st.zoom });

        // Label kecil kode & sisa stok di atas tumpukan
        const labelPos = proj(barang.gx + 0.44, barang.gy + 0.44, 0.45 + sisa * 0.24);
        ctx.fillStyle = sisa === 0 ? "#be123c" : kritis ? "#facc15" : "rgba(10,10,12,0.84)";
        ctx.fillRect(labelPos[0] - 20, labelPos[1] - 11, 40, 14);
        ctx.fillStyle = sisa === 0 ? "#ffffff" : kritis ? "#0a0a0c" : "#f4f4f5";
        ctx.font = "700 8.5px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${barang.singkat} ${sisa}`, labelPos[0], labelPos[1] - 1);
      }
      st.hitBox = hitBox;

      // 6. Partikel penjualan (+Rp...) melayang naik
      st.partikel = st.partikel.filter((p) => sekarang - p.lahir < 900);
      for (const p of st.partikel) {
        const progres = (sekarang - p.lahir) / 900;
        const pos = proj(p.x, p.y, p.z + progres * 1.4);
        ctx.globalAlpha = 1 - progres;
        ctx.fillStyle = "#facc15";
        ctx.font = "800 11px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(p.teks, pos[0], pos[1]);
        ctx.globalAlpha = 1;
      }

      ctx.restore();

      const butuhFrameBerikut =
        gerak &&
        (st.sedangKirim ||
          st.partikel.length > 0 ||
          faseRef.current === "banding" ||
          Math.abs(targetKam.zoom - st.zoom) > 0.005 ||
          Math.abs(targetKam.offsetX - st.ox) > 0.5 ||
          (faseRef.current === "jualan" && st.trukT > 0));

      if (butuhFrameBerikut) {
        frameId = window.requestAnimationFrame(gambar);
      }
    };

    frameId = window.requestAnimationFrame(gambar);
    return () => {
      aktif = false;
      window.cancelAnimationFrame(frameId);
    };
  }, [stok, fase, kamera, waktu, gerak]);

  function klikKanvas(event: React.MouseEvent<HTMLCanvasElement>) {
    const kanvas = kanvasRef.current;
    if (!kanvas) return;
    const rect = kanvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    // Cari tumpukan barang terdekat dari titik klik
    let cocok: { id: string; jarak: number } | null = null;
    for (const h of animRef.current.hitBox) {
      const jarak = Math.hypot(x - h.x, y - h.y);
      if (jarak <= h.r && (!cocok || jarak < cocok.jarak)) {
        cocok = { id: h.id, jarak };
      }
    }
    if (cocok) {
      const barang = DAFTAR_RAK.find((b) => b.id === cocok.id);
      if (barang) jual(barang);
    }
  }

  return (
    <div className="kartu relative overflow-hidden border-garis bg-permukaan p-4 sm:p-5">
      {/* Bar metrik simulasi + kontrol kamera & pencahayaan */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-garis pb-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-redup uppercase">Omzet simulasi</p>
            <p className="font-judul text-xl font-extrabold text-aksen tabular-nums">{formatRupiah(omzet)}</p>
          </div>
          <div className="h-7 w-px bg-garis" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-bold tracking-wider text-redup uppercase">Terjual</p>
            <p className="font-judul text-xl font-extrabold text-tinta tabular-nums">{terjual} item</p>
          </div>
          <div className="h-7 w-px bg-garis" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-bold tracking-wider text-redup uppercase">Menipis</p>
            <p className={`font-judul text-xl font-extrabold tabular-nums ${menipis.length > 0 ? "text-bahaya" : "text-sukses"}`}>
              {menipis.length} barang
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={gantiKamera} className="tombol-kedua min-h-10 px-3 text-xs">
            <IkonPutar className="size-3.5 text-aksen" />
            {PRESET_KAMERA[kamera].label}
          </button>
          <button
            type="button"
            onClick={() => aturWaktu((w) => (w === "malam" ? "pagi" : "malam"))}
            className="tombol-kedua min-h-10 px-3 text-xs"
          >
            {waktu === "malam" ? "Cahaya: Malam" : "Cahaya: Pagi"}
          </button>
          <button type="button" onClick={ulangi} aria-label="Ulangi simulasi" className="tombol-kedua min-h-10 px-3 text-xs">
            <IkonUlang className="size-3.5" />
            Ulangi
          </button>
        </div>
      </div>

      {/* Kanvas 3D Isometrik: Gudang Distributor Agen <-> Jalan Truk <-> Rak Warung */}
      <div className="relative my-3.5 overflow-hidden rounded-2xl border border-garis bg-latar">
        <canvas
          ref={kanvasRef}
          onClick={klikKanvas}
          role="img"
          aria-label="Diorama 3D interaktif Gudang Distributor Agen dan Rak Warung Kelontong"
          className="block h-64 w-full cursor-pointer sm:h-80"
        />
        <span className="pointer-events-none absolute bottom-2.5 left-3 rounded-lg bg-latar/85 px-2.5 py-1 text-[11px] font-semibold text-redup">
          Klik langsung tumpukan barang di rak warung 3D untuk menjual
        </span>
      </div>

      {/* Kontrol aksesibel & cepat tiap barang 3D (untuk HP & keyboard) */}
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {DAFTAR_RAK.map((barang) => {
          const sisa = stok[barang.id];
          const kritis = sisa <= 2;
          return (
            <button
              key={barang.id}
              type="button"
              onClick={() => jual(barang)}
              aria-label={`Jual 1 ${barang.nama}, sisa stok ${sisa}`}
              className={`flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-aksen ${
                sisa === 0
                  ? "border-rose-900/70 bg-bahaya-latar/60 text-bahaya"
                  : kritis
                    ? "border-aksen/60 bg-aksen-muda/50 text-tinta"
                    : "border-garis bg-latar text-tinta hover:border-zinc-500"
              }`}
            >
              <span className="text-[11px] font-bold leading-tight">{barang.nama.split(" ")[0]}</span>
              <span className={`mt-0.5 font-mono text-[10px] font-extrabold tabular-nums ${sisa === 0 ? "text-bahaya" : kritis ? "text-aksen" : "text-redup"}`}>
                {sisa}/{STOK_MAKS}
              </span>
            </button>
          );
        })}
      </div>

      {/* Log aktivitas + Panel Perbandingan & Kirim Truk */}
      <div className="mt-3.5 space-y-3">
        <p role="status" className="rounded-xl border border-garis bg-latar px-3.5 py-2.5 text-xs font-medium text-tinta">
          {terakhir}
        </p>

        <AnimatePresence mode="wait">
          {fase === "banding" && daftarBelanja.length > 0 ? (
            <motion.div
              key="panel-banding"
              initial={gerak ? { opacity: 0, y: 10 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={gerak ? { opacity: 0, y: -6 } : undefined}
              transition={{ duration: 0.2 }}
              className="rounded-2xl border border-aksen/55 bg-aksen-muda/45 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-judul text-sm font-extrabold text-tinta">
                  Draf Asisten: isi ulang {daftarBelanja.length} barang
                </p>
                <span className="rounded-full bg-aksen px-2.5 py-0.5 text-[11px] font-extrabold text-di-aksen">
                  Hemat {formatRupiah(hemat)}
                </span>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-aksen bg-permukaan p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <strong className="text-tinta">Agen Maju</strong>
                    <span className="font-bold text-aksen">Termurah</span>
                  </div>
                  <p className="mt-1 text-redup tabular-nums">
                    Barang {formatRupiah(subtotalA)} + ongkir {formatRupiah(ONGKIR_A)}
                  </p>
                  <p className="mt-1.5 font-judul text-base font-extrabold text-aksen tabular-nums">
                    {formatRupiah(totalA)}
                  </p>
                </div>
                <div className="rounded-xl border border-garis bg-latar p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <strong className="text-tinta">Agen Sentosa</strong>
                    <span className="text-redup">Pembanding</span>
                  </div>
                  <p className="mt-1 text-redup tabular-nums">
                    Barang {formatRupiah(subtotalB)} + ongkir {formatRupiah(ONGKIR_B)}
                  </p>
                  <p className="mt-1.5 font-judul text-base font-bold text-redup tabular-nums">
                    {formatRupiah(totalB)}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap justify-end gap-2">
                <button type="button" onClick={() => aturFase("jualan")} className="tombol-kedua min-h-10 px-3 text-xs">
                  Tolak draf
                </button>
                <button type="button" onClick={setujuiRestok} className="tombol-utama min-h-10 px-4 text-xs">
                  <IkonCentang className="size-4" />
                  Setujui &amp; isi rak
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="panel-aksi"
              initial={gerak ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={gerak ? { opacity: 0, y: -6 } : undefined}
              transition={{ duration: 0.18 }}
              className="flex flex-wrap items-center justify-between gap-2"
            >
              <span className="text-xs text-redup">
                {fase === "kirim"
                  ? "Truk Agen Maju sedang menuju warung..."
                  : daftarBelanja.length > 0
                    ? `${daftarBelanja.length} barang bisa diisi ulang dari Gudang Agen.`
                    : "Semua rak penuh. Ketuk barang di rak 3D untuk simulasi jualan."}
              </span>
              <button
                type="button"
                disabled={daftarBelanja.length === 0 || fase === "kirim"}
                onClick={() => aturFase("banding")}
                className="tombol-utama min-h-11 px-4 text-xs"
              >
                <IkonAsisten className="size-4" />
                Minta Asisten bandingkan Agen
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
