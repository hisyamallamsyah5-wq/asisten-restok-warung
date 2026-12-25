"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { IkonPanahKanan } from "@/components/tampilan/Ikon";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";

// Scroll row horizontal gaya GSAP ScrollTrigger (pin penuh + lintasan 300vw +
// kontrol langkah interaktif + watermark parallax + koreografi per-slide +
// pikap melaju dengan roda berputar di garis jalan bawah).

const TINGGI_HEADER = 73;

const garis = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function IlustrasiWarung({ penuh, className }: { penuh: boolean; className?: string }) {
  const isiRak = penuh
    ? [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]]
    : [[1, 0, 0, 1], [0, 0, 1, 0], [1, 0, 0, 0]];
  const panjangRenteng = penuh ? [5, 5, 5, 5, 5] : [2, 0, 3, 1, 0];

  return (
    <svg viewBox="0 0 320 230" className={className} aria-hidden="true" {...garis}>
      <path d="M8 80 40 40h240l32 40Z" />
      {Array.from({ length: 12 }, (_, i) => {
        const x = 50 + i * 20;
        return <path key={x} d={`M${x} 42 ${x + (x - 160) * 0.12} 78`} />;
      })}
      <path d="M28 80v148h264V80" />
      <rect x="112" y="88" width="96" height="16" rx="3" />
      <path d="M124 96h40M172 96h24" />
      {panjangRenteng.map((jumlah, i) => {
        const x = 48 + i * 14;
        return (
          <g key={x}>
            <path d={`M${x + 5} 80v6`} />
            {Array.from({ length: jumlah }, (_, j) => (
              <rect key={j} x={x} y={86 + j * 12} width="10" height="10" rx="1.5" />
            ))}
          </g>
        );
      })}
      <rect x="44" y="160" width="132" height="68" rx="3" />
      <path d="M44 192h132M60 172l14-10M66 180l20-14M120 206l14-10" />
      <path d="M58 188v-8h14v8M84 188v-10h12v10M140 222v-10h18v10" />
      <rect x="200" y="112" width="76" height="116" rx="2" />
      {[142, 172, 202].map((y) => <path key={y} d={`M200 ${y}h76`} />)}
      {isiRak.map((baris, b) =>
        baris.map((ada, k) =>
          ada ? <rect key={`${b}-${k}`} x={205 + k * 18} y={120 + b * 30} width="13" height="20" rx="2" /> : null,
        ),
      )}
      <path d="M0 228h320" />
    </svg>
  );
}

function IlustrasiGudang({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 230" className={className} aria-hidden="true" {...garis}>
      <path d="M14 228V84L180 36l166 48v144" />
      <path d="M14 84h332M150 58h60" />
      <rect x="30" y="112" width="104" height="116" rx="2" />
      {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M30 ${122 + i * 9}h104`} />)}
      <path d="M76 222h12" />
      <path d="M144 228v-8h40v8M164 220v-34" />
      <circle cx="164" cy="174" r="12" />
      <path d="m164 174 6-6M164 164v2" />
      {[
        [192, 204], [218, 204], [192, 180], [218, 180], [205, 156],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width="24" height="24" rx="1.5" />
          <path d={`M${x + 12} ${y}v8`} />
        </g>
      ))}
      {[
        [252, 210], [284, 210], [316, 210], [268, 192], [300, 192], [284, 174],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x - 15} y={y} width="30" height="18" rx="8" />
          <path d={`M${x - 6} ${y + 9}h12`} />
        </g>
      ))}
      <path d="M0 228h360" />
    </svg>
  );
}

function IlustrasiRakTerisi({ className }: { className?: string }) {
  return (
    <div className={`flex items-end justify-center gap-[4%] ${className ?? ""}`}>
      <IlustrasiWarung penuh className="h-full w-auto" />
      <svg viewBox="0 0 120 190" className="h-[82%] w-auto" aria-hidden="true" {...garis}>
        <path d="M10 6h100v164l-10-7-10 7-10-7-10 7-10-7-10 7-10-7-10 7-10-7-10 7Z" />
        <path d="M26 28h68M26 44h48M26 60h56M26 76h40" />
        <path d="M26 96h68" strokeDasharray="4 5" />
        <circle cx="60" cy="130" r="20" className="text-aksen" stroke="currentColor" />
        <path d="m50 130 7 7 14-15" className="text-aksen" stroke="currentColor" />
      </svg>
    </div>
  );
}

function Pikap({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 100" className={className} aria-hidden="true" {...garis}>
      <g data-bodi="">
        <rect x="20" y="34" width="34" height="20" rx="8" fill="#facc15" />
        <rect x="58" y="28" width="26" height="26" rx="1.5" fill="#facc15" />
        <rect x="88" y="36" width="28" height="18" rx="7" fill="#facc15" />
        <path d="M71 28v7" />
        <path d="M12 76V54h108v22M120 76V44l18-14h32l18 22v24" />
        <path d="M144 36h22l13 16h-35Z" />
        <path d="M8 76h184M186 62h6" />
      </g>
      <g data-roda="50">
        <circle cx="50" cy="82" r="14" fill="#12100a" />
        <circle cx="50" cy="82" r="5" />
        <path d="M50 68v28M36 82h28" />
      </g>
      <g data-roda="154">
        <circle cx="154" cy="82" r="14" fill="#12100a" />
        <circle cx="154" cy="82" r="5" />
        <path d="M154 68v28M140 82h28" />
      </g>
    </svg>
  );
}

function LatarJauh({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 160" className={className} overflow="visible" aria-hidden="true" {...garis} strokeWidth={1.5}>
      <path d="M100 160V30M86 40h28M400 160V30M386 40h28" />
      <path d="M100 40q150 34 300 0M400 40q150 34 300 0M100 46q150 34 300 0M400 46q150 34 300 0" />
      <path d="M180 160V92q0-20 22-30M180 104q-18-14-34-6M180 98q16-22 36-16M180 92q-6-24-24-28" />
      <path d="M520 160V100q0-18 18-26M520 110q-16-12-30-4M520 104q14-18 30-14" />
      <path d="M240 160v-46l40-28 40 28v46M232 120l48-40 48 40M268 160v-22h24v22" />
      <path d="M440 160v-34l30-22 30 22v34M434 130l36-30 36 30" />
      <path d="M0 160h600" />
    </svg>
  );
}

interface Pemberhentian {
  nomor: string;
  nama: string;
  subjudul: string;
  deskripsi: string;
  teks: string;
  href: string;
  Ilustrasi: ComponentType<{ className?: string }>;
}

const PEMBERHENTIAN: Pemberhentian[] = [
  {
    nomor: "01",
    nama: "Warung",
    subjudul: "Pantau stok harian",
    deskripsi: "Setiap penjualan di kasir langsung memotong stok. Begitu barang menipis, warung siap menyusun belanja.",
    teks: "Stok menipis? Catat di kasir",
    href: "#kasir",
    Ilustrasi: ({ className }) => <IlustrasiWarung penuh={false} className={className} />,
  },
  {
    nomor: "02",
    nama: "Gudang Agen",
    subjudul: "Hitung total termurah",
    deskripsi: "Asisten membaca harga grosir dan ongkir tiap Agen di wilayahmu, lalu mengurutkan yang paling hemat.",
    teks: "Bandingkan harga + ongkir",
    href: "#agen",
    Ilustrasi: IlustrasiGudang,
  },
  {
    nomor: "03",
    nama: "Rak Terisi",
    subjudul: "Kendali penuh pemilik",
    deskripsi: "Ubah jumlah, tolak, atau setujui draf pesanan. Tidak ada belanja yang terkirim tanpa izin pemilik.",
    teks: "Kamu yang setujui",
    href: "#persetujuan",
    Ilustrasi: IlustrasiRakTerisi,
  },
];

export default function PerjalananRestok() {
  const gerak = useBisaAnimasi();
  const bagianRef = useRef<HTMLElement>(null);
  const panggungRef = useRef<HTMLDivElement>(null);
  const gulirRef = useRef<HTMLDivElement>(null);
  const lintasanRef = useRef<HTMLDivElement>(null);
  const latarRef = useRef<HTMLDivElement>(null);
  const pikapRef = useRef<HTMLDivElement>(null);
  const triggerDesktopRef = useRef<ScrollTrigger | null>(null);

  const [langkahAktif, aturLangkahAktif] = useState(0);
  const langkahRef = useRef(0);

  useEffect(() => {
    if (!gerak || !bagianRef.current || !panggungRef.current || !lintasanRef.current) return;

    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    // 1. Desktop (>= 768px, persis cocok dengan breakpoint md: Tailwind): GSAP pinned horizontal scroll row
    mm.add("(min-width: 768px)", () => {
      const panggung = panggungRef.current;
      const lintasan = lintasanRef.current;
      const latar = latarRef.current;
      const pikap = pikapRef.current;
      if (!panggung || !lintasan || !pikap) return;

      const getDistance = () => Math.max(0, lintasan.scrollWidth - window.innerWidth);

      let arah = 1;
      const svgPikap = pikap.querySelector<SVGSVGElement>("svg");

      // Master horizontal tween (persis pola GoalJourney)
      const scrollTween = gsap.to(lintasan, {
        x: () => -getDistance(),
        ease: "none",
        scrollTrigger: {
          trigger: panggung,
          pin: true,
          scrub: 0.5,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          start: `top ${TINGGI_HEADER}px`,
          end: () => `+=${getDistance()}`,
          onUpdate: (self) => {
            const idx = Math.min(Math.floor(self.progress * PEMBERHENTIAN.length), PEMBERHENTIAN.length - 1);
            if (langkahRef.current !== idx) {
              langkahRef.current = idx;
              aturLangkahAktif(idx);
            }
            if (svgPikap && self.direction !== 0 && self.direction !== arah) {
              arah = self.direction;
              gsap.to(svgPikap, {
                scaleX: arah,
                duration: 0.28,
                ease: "power2.out",
                transformOrigin: "50% 50%",
                overwrite: "auto",
              });
            }
          },
        },
      });

      triggerDesktopRef.current = scrollTween.scrollTrigger ?? null;

      // Latar jauh parallax
      if (latar) {
        gsap.to(latar, {
          x: () => -getDistance() * 0.4,
          ease: "none",
          scrollTrigger: {
            trigger: panggung,
            start: `top ${TINGGI_HEADER}px`,
            end: () => `+=${getDistance()}`,
            scrub: 0.7,
            invalidateOnRefresh: true,
          },
        });
      }

      // Pikap melaju di garis jalan bawah dari kiri ke kanan + roda berputar (seperti bola di GoalJourney)
      const tlPikap = gsap.timeline({
        scrollTrigger: {
          trigger: panggung,
          start: `top ${TINGGI_HEADER}px`,
          end: () => `+=${getDistance()}`,
          scrub: 0.7,
          invalidateOnRefresh: true,
        },
      });

      tlPikap.fromTo(
        pikap,
        { x: 0 },
        { x: () => window.innerWidth * 0.72, duration: 1, ease: "none" },
        0,
      );

      const rodaBelakang = pikap.querySelector<SVGGElement>('[data-roda="50"]');
      const rodaDepan = pikap.querySelector<SVGGElement>('[data-roda="154"]');
      const bodi = pikap.querySelector<SVGGElement>("[data-bodi]");

      if (rodaBelakang) {
        tlPikap.to(rodaBelakang, { rotation: 2520, svgOrigin: "50 82", duration: 1, ease: "none" }, 0);
      }
      if (rodaDepan) {
        tlPikap.to(rodaDepan, { rotation: 2520, svgOrigin: "154 82", duration: 1, ease: "none" }, 0);
      }
      if (bodi) {
        tlPikap.to(bodi, { y: -2, repeat: 25, yoyo: true, duration: 1 / 26, ease: "sine.inOut" }, 0);
      }

      // Koreografi per-slide via containerAnimation (watermark parallax + fade-in teks & ilustrasi)
      const slides = lintasan.querySelectorAll<HTMLElement>("[data-slide]");
      slides.forEach((slide, idx) => {
        const watermark = slide.querySelector<HTMLElement>("[data-watermark]");
        const teks = slide.querySelector<HTMLElement>("[data-teks]");
        const visual = slide.querySelector<HTMLElement>("[data-visual]");

        if (watermark) {
          gsap.fromTo(
            watermark,
            { xPercent: idx === 0 ? 0 : 30 },
            {
              xPercent: -30,
              ease: "none",
              scrollTrigger: {
                trigger: slide,
                containerAnimation: scrollTween,
                start: idx === 0 ? "left left" : "left right",
                end: "right left",
                scrub: true,
              },
            },
          );
        }

        if (idx > 0 && teks) {
          gsap.fromTo(
            teks,
            { x: -80, opacity: 0.12 },
            {
              x: 0,
              opacity: 1,
              ease: "power3.out",
              scrollTrigger: {
                trigger: slide,
                containerAnimation: scrollTween,
                start: "left 85%",
                end: "left 32%",
                scrub: true,
              },
            },
          );
        }

        if (idx > 0 && visual) {
          gsap.fromTo(
            visual,
            { y: 36, scale: 0.92, opacity: 0.12 },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              ease: "power2.out",
              scrollTrigger: {
                trigger: slide,
                containerAnimation: scrollTween,
                start: "left 85%",
                end: "left 28%",
                scrub: true,
              },
            },
          );
        }
      });

      requestAnimationFrame(() => ScrollTrigger.refresh());

      return () => {
        triggerDesktopRef.current = null;
      };
    });

    // 2. HP (< 768px): gulir horizontal langsung dengan GSAP
    mm.add("(max-width: 767px)", () => {
      const gulir = gulirRef.current;
      const lintasan = lintasanRef.current;
      const pikap = pikapRef.current;
      if (!gulir || !lintasan || !pikap) return;

      let arah = 1;
      const svgPikap = pikap.querySelector<SVGSVGElement>("svg");
      const rodaBelakang = pikap.querySelector<SVGGElement>('[data-roda="50"]');
      const rodaDepan = pikap.querySelector<SVGGElement>('[data-roda="154"]');
      const bodi = pikap.querySelector<SVGGElement>("[data-bodi]");

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: lintasan,
          scroller: gulir,
          horizontal: true,
          start: "left left",
          end: "right right",
          scrub: 0.4,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const idx = Math.min(Math.floor(self.progress * PEMBERHENTIAN.length), PEMBERHENTIAN.length - 1);
            if (langkahRef.current !== idx) {
              langkahRef.current = idx;
              aturLangkahAktif(idx);
            }
            if (svgPikap && self.direction !== 0 && self.direction !== arah) {
              arah = self.direction;
              gsap.to(svgPikap, {
                scaleX: arah,
                duration: 0.25,
                ease: "power2.out",
                transformOrigin: "50% 50%",
                overwrite: "auto",
              });
            }
          },
        },
      });

      tl.fromTo(pikap, { x: 0 }, { x: () => window.innerWidth * 0.48, duration: 1, ease: "none" }, 0);
      if (rodaBelakang) tl.to(rodaBelakang, { rotation: 1800, svgOrigin: "50 82", duration: 1, ease: "none" }, 0);
      if (rodaDepan) tl.to(rodaDepan, { rotation: 1800, svgOrigin: "154 82", duration: 1, ease: "none" }, 0);
      if (bodi) tl.to(bodi, { y: -1.6, repeat: 19, yoyo: true, duration: 1 / 20, ease: "sine.inOut" }, 0);

      const slides = lintasan.querySelectorAll<HTMLElement>("[data-slide]");
      slides.forEach((slide, idx) => {
        if (idx === 0) return;
        gsap.fromTo(
          slide,
          { opacity: 0.2, y: 18 },
          {
            opacity: 1,
            y: 0,
            ease: "power2.out",
            scrollTrigger: {
              trigger: slide,
              scroller: gulir,
              horizontal: true,
              start: "left 90%",
              end: "left 30%",
              scrub: true,
            },
          },
        );
      });
    });

    if (typeof document !== "undefined" && document.fonts) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }

    return () => mm.revert();
  }, [gerak]);

  function keLangkah(indeks: number, instan = false) {
    langkahRef.current = indeks;
    aturLangkahAktif(indeks);

    const st = triggerDesktopRef.current;
    if (st) {
      const targetY = st.start + ((st.end - st.start) * indeks) / (PEMBERHENTIAN.length - 1);
      window.scrollTo({ top: targetY, behavior: instan ? "instant" : "smooth" });
      return;
    }

    const gulir = gulirRef.current;
    if (gulir) {
      const targetX = ((gulir.scrollWidth - gulir.clientWidth) * indeks) / (PEMBERHENTIAN.length - 1);
      gulir.scrollTo({ left: targetX, behavior: instan ? "instant" : "smooth" });
    }
  }

  return (
    <section
      ref={bagianRef}
      id="perjalanan"
      aria-labelledby="judul-perjalanan"
      className="relative w-full border-t border-garis bg-[#12100a] text-tinta"
    >
      <div
        ref={panggungRef}
        className="relative flex flex-col pt-8 pb-6 md:h-[calc(100dvh-73px)] md:overflow-clip md:pt-8 md:pb-0"
      >
        {/* Header mengambang + kontrol langkah (Prev / Step Pills / Next) seperti GoalJourney */}
        <div className="relative z-30 mx-auto flex w-full max-w-7xl flex-wrap items-end justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2
                id="judul-perjalanan"
                className="font-judul text-2xl leading-tight font-extrabold tracking-tight text-tinta sm:text-3xl lg:text-4xl"
              >
                Dari rak kosong sampai terisi lagi
              </h2>
              <span className="font-mono text-xs font-bold text-aksen">
                0{langkahAktif + 1} / 0{PEMBERHENTIAN.length}
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold text-redup sm:text-sm">
              Gulir terus, ikuti pikapnya.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => keLangkah(Math.max(0, langkahAktif - 1))}
              disabled={langkahAktif === 0}
              aria-label="Langkah sebelumnya"
              className="grid size-8 cursor-pointer place-items-center rounded-full border border-garis bg-latar/80 text-tinta transition-colors hover:border-aksen disabled:cursor-not-allowed disabled:opacity-35"
            >
              <span aria-hidden="true" className="text-sm font-bold">&lsaquo;</span>
            </button>

            <div
              role="group"
              aria-label="Tahapan perjalanan restok"
              className="flex items-center gap-1 rounded-full border border-garis bg-latar/80 p-1"
            >
              {PEMBERHENTIAN.map((item, idx) => {
                const aktif = idx === langkahAktif;
                return (
                  <button
                    key={item.nama}
                    type="button"
                    onClick={() => keLangkah(idx)}
                    aria-current={aktif ? "step" : undefined}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
                      aktif
                        ? "bg-aksen text-di-aksen"
                        : "text-redup hover:text-tinta"
                    }`}
                  >
                    <span className="font-mono">{item.nomor}</span>
                    <span className={aktif ? "" : "hidden sm:inline"}>{item.nama}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => keLangkah(Math.min(PEMBERHENTIAN.length - 1, langkahAktif + 1))}
              disabled={langkahAktif === PEMBERHENTIAN.length - 1}
              aria-label="Langkah berikutnya"
              className="grid size-8 cursor-pointer place-items-center rounded-full border border-garis bg-latar/80 text-tinta transition-colors hover:border-aksen disabled:cursor-not-allowed disabled:opacity-35"
            >
              <span aria-hidden="true" className="text-sm font-bold">&rsaquo;</span>
            </button>
          </div>
        </div>

        {/* Area scroll horizontal utama (300vw di desktop, geser halus di HP) */}
        <div className="relative flex-1">
          {/* Latar jauh parallax (desktop), rata tepat di garis atas jalan (76px) */}
          <div
            ref={latarRef}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[76px] left-0 hidden h-[28%] w-max text-krem opacity-25 md:flex"
          >
            {Array.from({ length: 5 }, (_, i) => <LatarJauh key={i} className="h-full w-auto" />)}
          </div>

          <div
            ref={gulirRef}
            className={`h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden pb-2 [scrollbar-width:thin] md:snap-none ${
              gerak ? "md:overflow-visible md:pb-0" : ""
            }`}
          >
            <div
              ref={lintasanRef}
              className="relative flex h-[500px] w-[300vw] flex-nowrap items-stretch sm:h-[520px] md:h-full"
            >
              {PEMBERHENTIAN.map((item, idx) => (
                <div
                  key={item.nama}
                  data-slide={idx}
                  className="relative flex h-full w-screen min-w-[100vw] shrink-0 snap-center flex-col justify-between px-5 pt-5 pb-[56px] sm:px-10 md:flex-row md:items-end md:justify-between md:gap-10 md:px-16 md:pb-[76px] lg:px-24"
                >
                  {/* Watermark angka besar parallax di latar belakang */}
                  <span
                    data-watermark=""
                    aria-hidden="true"
                    className="pointer-events-none absolute right-5 top-10 font-mono text-[32vw] leading-none font-black text-krem/[0.04] select-none md:right-16 md:top-1/2 md:-translate-y-1/2 md:text-[26vw]"
                  >
                    {item.nomor}
                  </span>

                  {/* Kolom kiri: judul besar + deskripsi ringkas + tautan tujuan */}
                  <div data-teks="" className="relative z-20 max-w-lg space-y-2 md:self-center md:space-y-4 md:pb-6">
                    <span className="inline-block rounded-full border border-aksen/40 bg-aksen-muda px-3 py-0.5 font-mono text-[11px] font-extrabold tracking-wider text-aksen uppercase">
                      Langkah {item.nomor}
                    </span>
                    <h3 className="font-judul text-3xl leading-[1.04] font-extrabold tracking-[-0.03em] text-tinta sm:text-5xl lg:text-6xl">
                      {item.nama}
                    </h3>
                    <p className="font-judul text-base font-bold text-aksen sm:text-xl">
                      {item.subjudul}
                    </p>
                    <p className="max-w-md text-xs leading-relaxed text-redup sm:text-base">
                      {item.deskripsi}
                    </p>
                    <div className="pt-0.5">
                      <a
                        href={item.href}
                        onFocus={() => keLangkah(idx, true)}
                        className="tautan-garis inline-flex items-center gap-2 text-sm font-bold text-krem sm:text-base"
                      >
                        {item.teks}
                        <IkonPanahKanan className="size-4 text-aksen" />
                      </a>
                    </div>
                  </div>

                  {/* Kolom kanan: ilustrasi garis rata tepat di garis atas jalan tanpa kotak kartu */}
                  <div
                    data-visual=""
                    className="relative z-10 mt-auto flex h-44 w-full items-end justify-center sm:h-52 md:mt-0 md:h-[min(48vh,360px)] md:w-[46%]"
                  >
                    <item.Ilustrasi className="h-full w-auto max-w-full text-krem/85" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Garis jalan menyambung di bawah + pikap melaju maju dengan roda berputar */}
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 md:bottom-5">
            <div
              aria-hidden="true"
              className="h-11 border-y border-krem/45 bg-[repeating-linear-gradient(90deg,rgb(255_248_231/0.5)_0_28px,transparent_28px_56px)] bg-[length:100%_2px] bg-center bg-no-repeat md:h-14"
            />
            <div
              ref={pikapRef}
              className="absolute bottom-2 left-6 will-change-transform md:bottom-3 md:left-12"
            >
              <Pikap className="h-14 w-auto text-krem sm:h-16 md:h-20" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
