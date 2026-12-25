"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { IkonPanahKanan } from "@/components/tampilan/Ikon";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";
import { inisialProduk } from "@/lib/gambar";
import type { Produk } from "@/lib/types";

type StatusStok = "habis" | "menipis" | "aman";

type SlotRak = {
  produk: Produk;
  status: StatusStok;
  tingkat: number; // 0 = rak atas, 1 = rak bawah
  kolom: number; // 0..3
  tumpukan: number; // 0..4 kardus
  kode: string;
};

type AreaHit = {
  id: string;
  cx: number;
  cy: number;
  r: number;
};

const WARNA_STATUS: Record<StatusStok, { atas: string; kiri: string; kanan: string; pita: string; label: string }> = {
  habis: { atas: "#fb7185", kiri: "#e11d48", kanan: "#9f1239", pita: "#ffe4e6", label: "Habis" },
  menipis: { atas: "#fde047", kiri: "#facc15", kanan: "#a16207", pita: "#fef9c3", label: "Menipis" },
  aman: { atas: "#fff8e7", kiri: "#dfd5bc", kanan: "#b5aa90", pita: "#c9b58d", label: "Aman" },
};

const DURASI_JATUH_MS = 640;

function hitungStatus(item: Produk): StatusStok {
  if (item.stok <= 0) return "habis";
  if (item.stok <= item.stok_minimum) return "menipis";
  return "aman";
}

function hitungTumpukan(item: Produk): number {
  if (item.stok <= 0) return 0;
  const min = Math.max(1, item.stok_minimum);
  const rasio = item.stok / min;
  if (item.stok <= item.stok_minimum) {
    return rasio <= 0.5 ? 1 : 2;
  }
  if (rasio < 1.8) return 2;
  if (rasio < 3) return 3;
  return 4;
}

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
  garis = "rgba(10, 10, 12, 0.36)",
) {
  const p100 = proj(x + dx, y, z);
  const p110 = proj(x + dx, y + dy, z);
  const p010 = proj(x, y + dy, z);
  const p001 = proj(x, y, z + dz);
  const p101 = proj(x + dx, y, z + dz);
  const p111 = proj(x + dx, y + dy, z + dz);
  const p011 = proj(x, y + dy, z + dz);

  ctx.lineWidth = 0.85;
  ctx.strokeStyle = garis;

  // Sisi kiri (depan kiri)
  ctx.beginPath();
  ctx.moveTo(p010[0], p010[1]);
  ctx.lineTo(p110[0], p110[1]);
  ctx.lineTo(p111[0], p111[1]);
  ctx.lineTo(p011[0], p011[1]);
  ctx.closePath();
  ctx.fillStyle = kiri;
  ctx.fill();
  ctx.stroke();

  // Sisi kanan (depan kanan)
  ctx.beginPath();
  ctx.moveTo(p100[0], p100[1]);
  ctx.lineTo(p110[0], p110[1]);
  ctx.lineTo(p111[0], p111[1]);
  ctx.lineTo(p101[0], p101[1]);
  ctx.closePath();
  ctx.fillStyle = kanan;
  ctx.fill();
  ctx.stroke();

  // Sisi atas
  ctx.beginPath();
  ctx.moveTo(p001[0], p001[1]);
  ctx.lineTo(p101[0], p101[1]);
  ctx.lineTo(p111[0], p111[1]);
  ctx.lineTo(p011[0], p011[1]);
  ctx.closePath();
  ctx.fillStyle = atas;
  ctx.fill();
  ctx.stroke();
}

export default function RakWarung3D({ produk }: { produk: Produk[] }) {
  const router = useRouter();
  const gerak = useBisaAnimasi();
  const pembungkusRef = useRef<HTMLDivElement>(null);
  const kanvasRef = useRef<HTMLCanvasElement>(null);
  const hitRef = useRef<AreaHit[]>([]);
  const aktifIdRef = useRef<string | null>(null);
  const terlihatRef = useRef(true);
  const sudahJatuhRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const tipeSentuhRef = useRef(false);

  const [aktifId, aturAktifId] = useState<string | null>(null);

  // Prioritaskan barang habis & menipis agar selalu tampil di rak 2 tingkat (maks 8 slot)
  const slots = useMemo<SlotRak[]>(() => {
    const urut = [...produk].sort((a, b) => {
      const prioritas = (s: StatusStok) => (s === "habis" ? 0 : s === "menipis" ? 1 : 2);
      const pa = prioritas(hitungStatus(a));
      const pb = prioritas(hitungStatus(b));
      if (pa !== pb) return pa - pb;
      return a.stok / Math.max(1, a.stok_minimum) - b.stok / Math.max(1, b.stok_minimum);
    });
    return urut.slice(0, 8).map((item, indeks) => ({
      produk: item,
      status: hitungStatus(item),
      tingkat: indeks < 4 ? 0 : 1,
      kolom: indeks % 4,
      tumpukan: hitungTumpukan(item),
      kode: inisialProduk(item.nama),
    }));
  }, [produk]);

  const slotAktif = slots.find((s) => s.produk.id === aktifId) ?? null;

  const gambar = useCallback(
    (waktuBerjalan: number) => {
      const kanvas = kanvasRef.current;
      if (!kanvas) return;
      let ctx: CanvasRenderingContext2D | null = null;
      try {
        ctx = kanvas.getContext("2d");
      } catch {
        return;
      }
      if (!ctx) return;

      const lebar = kanvas.clientWidth || 540;
      const tinggi = kanvas.clientHeight || 248;
      const dpr = Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 1.5);
      const targetW = Math.round(lebar * dpr);
      const targetH = Math.round(tinggi * dpr);
      if (kanvas.width !== targetW || kanvas.height !== targetH) {
        kanvas.width = targetW;
        kanvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, lebar, tinggi);

      const skala = Math.min(lebar / 10.8, tinggi / 8.2);
      const asalX = lebar * 0.43;
      const asalY = tinggi * 0.46;

      const proj = (x: number, y: number, z: number): [number, number] => [
        asalX + (x - y) * skala * 0.86,
        asalY + (x + y) * skala * 0.44 - z * skala * 0.86,
      ];

      // 1. Lantai panggung isometrik (mirip panggung diorama referensi)
      gambarBalok(ctx, proj, -0.3, -0.3, -0.34, 6.2, 3.6, 0.34, "#23232a", "#18181d", "#111115", "rgba(255,248,231,0.08)");

      // Garis ubin halus di lantai
      ctx.strokeStyle = "rgba(255, 248, 231, 0.06)";
      ctx.lineWidth = 0.75;
      for (let gx = 1; gx <= 5; gx++) {
        const a = proj(gx, -0.25, 0);
        const b = proj(gx, 3.25, 0);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      for (let gy = 0.8; gy <= 2.6; gy += 0.9) {
        const a = proj(-0.25, gy, 0);
        const b = proj(5.85, gy, 0);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }

      // 2. Dinding belakang warung + jendela hangat
      gambarBalok(ctx, proj, -0.1, -0.15, 0, 5.7, 0.22, 3.25, "#2c2c34", "#222229", "#17171c");

      // Jendela hangat bercahaya di dinding belakang kanan
      const j0 = proj(4.35, 0.08, 1.35);
      const j1 = proj(5.25, 0.08, 1.35);
      const j2 = proj(5.25, 0.08, 2.45);
      const j3 = proj(4.35, 0.08, 2.45);
      ctx.beginPath();
      ctx.moveTo(j0[0], j0[1]);
      ctx.lineTo(j1[0], j1[1]);
      ctx.lineTo(j2[0], j2[1]);
      ctx.lineTo(j3[0], j3[1]);
      ctx.closePath();
      ctx.fillStyle = "rgba(250, 204, 21, 0.24)";
      ctx.fill();
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 1;
      ctx.stroke();

      // 3. Tiang rak besi belakang
      for (const tx of [0.15, 5.35]) {
        gambarBalok(ctx, proj, tx, 0.12, 0, 0.14, 0.14, 3.2, "#52525b", "#3f3f46", "#27272a");
      }

      // 4. Papan rak tingkat atas (tingkat 0)
      gambarBalok(ctx, proj, 0.15, 0.15, 1.48, 5.35, 1.22, 0.14, "#363640", "#272730", "#1c1c23");

      // 5. Papan rak tingkat bawah (tingkat 1)
      gambarBalok(ctx, proj, 0.15, 1.45, 0.16, 5.35, 1.32, 0.14, "#363640", "#272730", "#1c1c23");

      // Label garis harga tipis di bibir rak bawah & atas
      for (const [py, pz] of [[1.37, 1.5], [2.77, 0.18]] as const) {
        const s0 = proj(0.2, py, pz);
        const s1 = proj(5.45, py, pz);
        ctx.beginPath();
        ctx.moveTo(s0[0], s0[1]);
        ctx.lineTo(s1[0], s1[1]);
        ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // 6. Gambar kardus per slot (urut dari belakang ke depan: tingkat 0 lalu tingkat 1, kolom 0..3)
      const hitBaru: AreaHit[] = [];
      const selesaiSemua = waktuBerjalan >= DURASI_JATUH_MS;

      slots.forEach((slot, indeks) => {
        const bx = 0.42 + slot.kolom * 1.24;
        const by = slot.tingkat === 0 ? 0.36 : 1.66;
        const dasarZ = slot.tingkat === 0 ? 1.62 : 0.3;
        const palet = WARNA_STATUS[slot.status];
        const terpilih = aktifIdRef.current === slot.produk.id;

        // Progres jatuh berurutan saat masuk pertama kali (< 700ms)
        const mulai = indeks * 42;
        const pMentah = selesaiSemua ? 1 : Math.max(0, Math.min(1, (waktuBerjalan - mulai) / 280));
        const pHalus = 1 - Math.pow(1 - pMentah, 3);
        const jatuhZ = (1 - pHalus) * 1.9;
        const angkatHover = terpilih ? 0.12 : 0;

        // Bayangan tipis di bawah tumpukan
        const sh0 = proj(bx + 0.05, by + 0.05, dasarZ + 0.005);
        const sh1 = proj(bx + 0.94, by + 0.05, dasarZ + 0.005);
        const sh2 = proj(bx + 0.94, by + 0.94, dasarZ + 0.005);
        const sh3 = proj(bx + 0.05, by + 0.94, dasarZ + 0.005);
        ctx.beginPath();
        ctx.moveTo(sh0[0], sh0[1]);
        ctx.lineTo(sh1[0], sh1[1]);
        ctx.lineTo(sh2[0], sh2[1]);
        ctx.lineTo(sh3[0], sh3[1]);
        ctx.closePath();
        ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
        ctx.fill();

        if (slot.tumpukan === 0) {
          // Slot habis: alas peringatan merah pipih
          gambarBalok(
            ctx,
            proj,
            bx + 0.06,
            by + 0.06,
            dasarZ + jatuhZ + angkatHover,
            0.84,
            0.84,
            0.16,
            palet.atas,
            palet.kiri,
            palet.kanan,
            terpilih ? "#fff8e7" : "rgba(10,10,12,0.45)",
          );
        } else {
          // Tumpukan kardus proporsional terhadap stok
          const tinggiKardus = 0.27;
          for (let k = 0; k < slot.tumpukan; k++) {
            const kz = dasarZ + k * (tinggiKardus + 0.025) + jatuhZ + angkatHover;
            gambarBalok(
              ctx,
              proj,
              bx + 0.05,
              by + 0.05,
              kz,
              0.86,
              0.86,
              tinggiKardus,
              palet.atas,
              palet.kiri,
              palet.kanan,
              terpilih ? "#fff8e7" : "rgba(10, 10, 12, 0.38)",
            );
            // Garis lakban di sisi atas kardus paling atas
            if (k === slot.tumpukan - 1) {
              const t0 = proj(bx + 0.48, by + 0.08, kz + tinggiKardus);
              const t1 = proj(bx + 0.48, by + 0.88, kz + tinggiKardus);
              ctx.beginPath();
              ctx.moveTo(t0[0], t0[1]);
              ctx.lineTo(t1[0], t1[1]);
              ctx.strokeStyle = palet.pita;
              ctx.lineWidth = 1.6;
              ctx.stroke();
            }
          }
        }

        const puncakZ = dasarZ + Math.max(0.2, slot.tumpukan * 0.295) + angkatHover;
        const tengah = proj(bx + 0.48, by + 0.48, puncakZ * 0.72 + dasarZ * 0.28);
        hitBaru.push({ id: slot.produk.id, cx: tengah[0], cy: tengah[1], r: Math.max(22, skala * 0.65) });

        // Kode singkat di atas kardus jika dipilih atau ukuran cukup
        if (terpilih) {
          const atasTitik = proj(bx + 0.48, by + 0.48, puncakZ + 0.22);
          ctx.beginPath();
          ctx.arc(atasTitik[0], atasTitik[1], 3.5, 0, Math.PI * 2);
          ctx.fillStyle = "#facc15";
          ctx.fill();
        }
      });

      // 7. Atap kanopi seng belang kuning-krem tipis di bagian atas belakang
      const jumlahBelang = 11;
      const lebarBelang = 5.6 / jumlahBelang;
      for (let i = 0; i < jumlahBelang; i++) {
        const kuning = i % 2 === 0;
        gambarBalok(
          ctx,
          proj,
          0.02 + i * lebarBelang,
          -0.08,
          3.18,
          lebarBelang,
          1.35,
          0.11,
          kuning ? "#facc15" : "#fff8e7",
          kuning ? "#ca8a04" : "#d6ccb4",
          kuning ? "#854d0e" : "#a3987d",
          "rgba(10,10,12,0.22)",
        );
      }

      // Tiang depan kanan-kiri tipis penyangga rak
      gambarBalok(ctx, proj, 0.15, 2.66, 0, 0.1, 0.1, 0.3, "#52525b", "#3f3f46", "#27272a");
      gambarBalok(ctx, proj, 5.4, 2.66, 0, 0.1, 0.1, 0.3, "#52525b", "#3f3f46", "#27272a");

      hitRef.current = hitBaru;
    },
    [slots],
  );

  // Hentikan rAF saat tidak terlihat atau tab tersembunyi; gambar sekali saat diam
  useEffect(() => {
    const hentikan = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    const mulaiMasuk = () => {
      hentikan();
      if (!gerak || sudahJatuhRef.current || !terlihatRef.current || (typeof document !== "undefined" && document.hidden)) {
        sudahJatuhRef.current = true;
        gambar(DURASI_JATUH_MS);
        return;
      }
      const awal = performance.now();
      const langkah = (sekarang: number) => {
        if (!terlihatRef.current || document.hidden) {
          hentikan();
          return;
        }
        const elapsed = sekarang - awal;
        gambar(elapsed);
        if (elapsed < DURASI_JATUH_MS) {
          rafRef.current = requestAnimationFrame(langkah);
        } else {
          sudahJatuhRef.current = true;
          rafRef.current = null;
        }
      };
      rafRef.current = requestAnimationFrame(langkah);
    };

    mulaiMasuk();

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined" && pembungkusRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          const tampak = entries.some((e) => e.isIntersecting);
          terlihatRef.current = tampak;
          if (!tampak) {
            hentikan();
          } else if (!sudahJatuhRef.current) {
            mulaiMasuk();
          } else {
            gambar(DURASI_JATUH_MS);
          }
        },
        { threshold: 0.15 },
      );
      observer.observe(pembungkusRef.current);
    }

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && kanvasRef.current) {
      resizeObserver = new ResizeObserver(() => {
        if (terlihatRef.current && !document.hidden) {
          gambar(sudahJatuhRef.current ? DURASI_JATUH_MS : DURASI_JATUH_MS);
        }
      });
      resizeObserver.observe(kanvasRef.current);
    }

    const padaVisibilitas = () => {
      if (document.hidden) {
        hentikan();
      } else if (terlihatRef.current) {
        gambar(DURASI_JATUH_MS);
      }
    };
    document.addEventListener("visibilitychange", padaVisibilitas);

    return () => {
      hentikan();
      observer?.disconnect();
      resizeObserver?.disconnect();
      document.removeEventListener("visibilitychange", padaVisibilitas);
    };
  }, [gambar, gerak]);

  // Gambar ulang sekali ketika slot yang di-hover berubah (tanpa loop)
  useEffect(() => {
    aktifIdRef.current = aktifId;
    if (sudahJatuhRef.current && terlihatRef.current && (typeof document === "undefined" || !document.hidden)) {
      gambar(DURASI_JATUH_MS);
    }
  }, [aktifId, gambar]);

  function cariSlotDiTitik(clientX: number, clientY: number): string | null {
    const kanvas = kanvasRef.current;
    if (!kanvas) return null;
    const rect = kanvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let terdekat: { id: string; jarak: number } | null = null;
    for (const area of hitRef.current) {
      const dx = x - area.cx;
      const dy = y - area.cy;
      const jarak = Math.hypot(dx, dy);
      if (jarak <= area.r && (!terdekat || jarak < terdekat.jarak)) {
        terdekat = { id: area.id, jarak };
      }
    }
    return terdekat?.id ?? null;
  }

  function padaGerakPointer(event: PointerEvent<HTMLCanvasElement>) {
    if (event.pointerType !== "mouse") return;
    const cocok = cariSlotDiTitik(event.clientX, event.clientY);
    if (cocok !== aktifIdRef.current) {
      aturAktifId(cocok);
    }
  }

  function padaKlikKanvas(event: PointerEvent<HTMLCanvasElement>) {
    const cocok = cariSlotDiTitik(event.clientX, event.clientY);
    if (event.pointerType !== "mouse") {
      tipeSentuhRef.current = true;
      if (cocok && cocok !== aktifIdRef.current) {
        aturAktifId(cocok);
        return;
      }
    }
    router.push("/admin/produk");
  }

  return (
    <section
      ref={pembungkusRef}
      aria-labelledby="judul-rak-3d"
      className="kartu min-h-[360px] overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-garis bg-halus/50 px-5 py-3.5 sm:px-6">
        <div>
          <h2 id="judul-rak-3d" className="font-judul text-base font-extrabold text-tinta sm:text-lg">
            Rak warung 3D
          </h2>
          <p className="text-xs text-redup">
            Tinggi tumpukan mengikuti stok asli. Ketuk rak untuk kelola produk.
          </p>
        </div>
        <Link href="/admin/produk" className="tautan-garis text-xs font-bold text-aksen">
          Kelola stok
          <IkonPanahKanan className="size-3.5" />
        </Link>
      </div>

      <div className="relative bg-[#12100a] p-4 sm:px-6">
        {slots.length === 0 ? (
          <div className="grid h-[248px] place-items-center rounded-xl border border-dashed border-garis text-center">
            <p className="text-sm text-redup">Tambahkan produk untuk menampilkan rak warung 3D.</p>
          </div>
        ) : (
          <div className="relative">
            <canvas
              ref={kanvasRef}
              onPointerMove={padaGerakPointer}
              onPointerLeave={() => { if (!tipeSentuhRef.current) aturAktifId(null); }}
              onPointerUp={padaKlikKanvas}
              role="img"
              aria-label={`Visualisasi rak warung 3D untuk ${slots.length} produk. Klik untuk membuka halaman Produk.`}
              className="block h-[248px] w-full cursor-pointer select-none"
            />

            {/* Info barang yang di-hover atau di-tap */}
            <div
              aria-live="polite"
              className="mt-2 flex min-h-10 flex-wrap items-center justify-between gap-2 rounded-xl border border-garis bg-permukaan px-3.5 py-2 text-xs"
            >
              {slotAktif ? (
                <>
                  <span className="font-bold text-tinta">
                    {slotAktif.produk.nama}
                    <span className="ml-2 font-mono font-semibold text-redup">
                      {slotAktif.produk.stok === 0
                        ? "Stok habis"
                        : `Tersisa ${slotAktif.produk.stok} ${slotAktif.produk.satuan} (min. ${slotAktif.produk.stok_minimum})`}
                    </span>
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 font-bold ${
                      slotAktif.status === "habis"
                        ? "bg-bahaya-latar text-bahaya"
                        : slotAktif.status === "menipis"
                          ? "bg-aksen-muda text-aksen"
                          : "bg-halus text-krem"
                    }`}
                  >
                    {WARNA_STATUS[slotAktif.status].label}
                  </span>
                </>
              ) : (
                <div className="flex w-full flex-wrap items-center justify-between gap-2 text-redup">
                  <span>Arahkan kursor atau ketuk kardus untuk melihat sisa stok.</span>
                  <span className="flex items-center gap-3 font-semibold">
                    <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-bahaya" />Habis</span>
                    <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-aksen" />Menipis</span>
                    <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-krem" />Aman</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Daftar teks tersembunyi (sr-only) dengan data stok asli yang sama */}
        <ul className="sr-only" aria-label="Ringkasan stok pada rak warung 3D">
          {slots.map(({ produk: item, status }) => (
            <li key={item.id}>
              {`${item.nama}: tersisa ${item.stok} ${item.satuan}, batas minimum ${item.stok_minimum} ${item.satuan}, status ${WARNA_STATUS[status].label}`}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
