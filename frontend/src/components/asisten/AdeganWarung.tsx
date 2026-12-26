"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { useBisaAnimasi } from "@/hooks/useBisaAnimasi";
import { useDataAdmin } from "@/hooks/useDataAdmin";
import type { LangkahAgen, Produk } from "@/lib/types";

export type StatusRobot =
  | "siap"
  | "berjalan"
  | "menunggu_persetujuan"
  | "selesai"
  | "gagal";

type Properti = {
  status: StatusRobot;
  mode?: "penuh" | "mini";
  langkah?: LangkahAgen[];
  pesanError?: string;
  pilihPerintah?: (perintah: string) => void;
  produkAwal?: Produk[];
  children?: ReactNode;
};

type StatusStok = "habis" | "menipis" | "aman";
type BentukBarang = "karung" | "botol" | "gulungan" | "kardus";
type WarnaIso = readonly [atas: string, kiri: string, kanan: string];

type ZonaRak = {
  id: string;
  x: number;
  y: number;
  panjang: number;
  arahY: boolean;
  tingkat: number;
  labelPos: readonly [number, number, number];
  maksSlot: number;
};

type DataKategori = {
  kategori: string;
  produk: Produk[];
  jumlahHabis: number;
  jumlahMenipis: number;
  jumlahKritis: number;
};

type KelompokKategori = {
  kategori: string;
  produk: Produk[];
  zona: ZonaRak;
  tampil: Produk[];
  sisa: number;
  dipilih: boolean;
};

const TEKS_STATUS: Record<StatusRobot, { lencana: string; dialog: string }> = {
  siap: { lencana: "Siap", dialog: "Siap cek rak & bantu restok!" },
  berjalan: { lencana: "Bekerja", dialog: "Lagi keliling lorong cek stok…" },
  menunggu_persetujuan: {
    lencana: "Menunggu setuju",
    dialog: "Draf siap. Boleh dikirim?",
  },
  selesai: { lencana: "Selesai", dialog: "Stok beres, rak siap terisi!" },
  gagal: { lencana: "Kendala", dialog: "Ada kendala memproses perintah." },
};

const DIALOG_TOOL: Record<string, string> = {
  tulis_rencana: "Menyusun rencana belanja…",
  cek_stok: "Memeriksa stok tiap rak…",
  lihat_penjualan: "Meninjau penjualan di kasir…",
  bandingkan_agen: "Membandingkan harga Agen…",
  buat_draft_pesanan: "Menyusun draf pesanan…",
  kirim_pesanan: "Menunggu persetujuan pemilik…",
  ubah_harga_jual: "Menyiapkan usulan harga baru…",
};

const WARNA_KREM: WarnaIso = ["#fff8e7", "#dfd5bc", "#b5aa90"];
const WARNA_KUNING: WarnaIso = ["#fde047", "#eab308", "#a16207"];
const WARNA_MERAH: WarnaIso = ["#fb7185", "#e11d48", "#9f1239"];
const WARNA_BESI: WarnaIso = ["#52525b", "#3a3a42", "#27272a"];
const WARNA_KARUNG: WarnaIso = ["#e7dcc0", "#c9bc9a", "#a89b7a"];
const WARNA_MONITOR: WarnaIso = ["#27272a", "#18181b", "#09090b"];

// Proyeksi isometrik presisi dalam viewBox 0 0 840 360 agar seluruh lantai & meja kasir terlihat di 1280x600
const OX = 390;
const OY = 72;
const KX = 24;
const KY = 10.0;
const KZ = 18.5;

const MAKS_ZONA = 6;
const MAKS_HASIL_CARI = 8;
const MAKS_ITEM_DIALOG = 50;

function iso(x: number, y: number, z = 0): readonly [number, number] {
  return [
    Math.round((OX + (x - y) * KX) * 10) / 10,
    Math.round((OY + (x + y) * KY - z * KZ) * 10) / 10,
  ];
}

function titik(daftar: readonly (readonly [number, number, number])[]): string {
  return daftar.map(([x, y, z]) => iso(x, y, z).join(",")).join(" ");
}

function hitungStatusStok(item: Produk): StatusStok {
  if (item.stok <= 0) return "habis";
  if (item.stok <= item.stok_minimum) return "menipis";
  return "aman";
}

function peringkatStok(s: StatusStok): number {
  return s === "habis" ? 0 : s === "menipis" ? 1 : 2;
}

export function tentukanBentukBarang(item: Pick<Produk, "nama" | "kategori">): BentukBarang {
  const teks = `${item.nama} ${item.kategori}`.toLowerCase();
  if (/(beras|tepung|gandum|sagu|terigu)/.test(teks)) return "karung";
  if (/(minum|botol|galon|sirup|jus|soda|teh|kopi|susu|air\s*mineral)/.test(teks)) return "botol";
  if (/(plastik|kresek|kantong|gulung|tisu|lakban|wrap|sedotan|kertas\s*nasi)/.test(teks)) return "gulungan";
  return "kardus";
}

// 6 zona rak: 4 di sepanjang kedua dinding (3 tingkat) + 2 rak tengah (2 tingkat)
const ZONA_RAK: readonly ZonaRak[] = [
  { id: "dinding-kanan-1", x: 1.2, y: 0.25, panjang: 4.4, arahY: false, tingkat: 3, labelPos: [3.4, 0.05, 3.55], maksSlot: 6 },
  { id: "dinding-kanan-2", x: 8.4, y: 0.25, panjang: 4.8, arahY: false, tingkat: 3, labelPos: [10.8, 0.05, 3.55], maksSlot: 6 },
  { id: "dinding-kiri-1", x: 0.25, y: 1.6, panjang: 4.2, arahY: true, tingkat: 3, labelPos: [0.05, 3.7, 3.55], maksSlot: 5 },
  { id: "dinding-kiri-2", x: 0.25, y: 6.8, panjang: 4.2, arahY: true, tingkat: 3, labelPos: [0.05, 8.9, 3.55], maksSlot: 5 },
  { id: "tengah-kiri", x: 3.4, y: 6.4, panjang: 3.6, arahY: false, tingkat: 2, labelPos: [5.2, 6.2, 2.55], maksSlot: 4 },
  { id: "tengah-kanan", x: 10.0, y: 6.6, panjang: 3.2, arahY: false, tingkat: 2, labelPos: [11.6, 6.4, 2.55], maksSlot: 4 },
];

const RAK_DEKOR_TENGAH = [ZONA_RAK[4], ZONA_RAK[5]] as const;

const TUMPUKAN_LANTAI: readonly (readonly [number, number, number])[] = [
  [3.4, 9.5, 0],
  [4.55, 9.5, 0],
  [3.4, 10.6, 0],
  [4.55, 10.6, 0],
  [3.95, 9.85, 0.54],
];

function KotakIso({
  x,
  y,
  z,
  a,
  b,
  c,
  warna,
  sorot = false,
}: {
  x: number;
  y: number;
  z: number;
  a: number;
  b: number;
  c: number;
  warna: WarnaIso;
  sorot?: boolean;
}) {
  const garis = sorot ? "#facc15" : "#0a0a0c";
  const tebal = sorot ? 1.8 : 0.75;
  return (
    <>
      <polygon
        points={titik([
          [x, y + b, z],
          [x + a, y + b, z],
          [x + a, y + b, z + c],
          [x, y + b, z + c],
        ])}
        fill={warna[1]}
        stroke={garis}
        strokeWidth={tebal}
      />
      <polygon
        points={titik([
          [x + a, y, z],
          [x + a, y + b, z],
          [x + a, y + b, z + c],
          [x + a, y, z + c],
        ])}
        fill={warna[2]}
        stroke={garis}
        strokeWidth={tebal}
      />
      <polygon
        points={titik([
          [x, y, z + c],
          [x + a, y, z + c],
          [x + a, y + b, z + c],
          [x, y + b, z + c],
        ])}
        fill={warna[0]}
        stroke={garis}
        strokeWidth={tebal}
      />
    </>
  );
}

// Bentuk barang isometrik sesuai kategori: karung, botol, gulungan, atau kardus
function ObjekBarangIso({
  bentuk,
  x,
  y,
  z,
  h,
  warna,
  sorot,
}: {
  bentuk: BentukBarang;
  x: number;
  y: number;
  z: number;
  h: number;
  warna: WarnaIso;
  sorot: boolean;
}) {
  const pusat = iso(x + 0.38, y + 0.38, z);
  const atas = iso(x + 0.38, y + 0.38, z + h + 0.32);
  const garis = sorot ? "#facc15" : "#0a0a0c";
  const tebal = sorot ? 1.8 : 0.8;

  return (
    <>
      {bentuk === "karung" ? (
        <g>
          {/* Badan karung menggembung + ikatan atas */}
          <ellipse cx={pusat[0]} cy={pusat[1] - 5} rx="12" ry="7.5" fill={warna[1]} stroke={garis} strokeWidth={tebal} />
          <path
            d={`M${pusat[0] - 11} ${pusat[1] - 6}q0-9 11-11q11 2 11 11q-11 5-22 0z`}
            fill={warna[0]}
            stroke={garis}
            strokeWidth={tebal}
          />
          <path
            d={`M${pusat[0] - 4} ${pusat[1] - 17}l4-4 4 4q-4 2-8 0z`}
            fill={warna[2]}
            stroke={garis}
            strokeWidth="0.7"
          />
          <line x1={pusat[0] - 6} y1={pusat[1] - 13} x2={pusat[0] + 6} y2={pusat[1] - 13} stroke={warna[2]} strokeWidth="1.2" />
        </g>
      ) : bentuk === "botol" ? (
        <g>
          {/* Dua botol minuman berdiri berdampingan */}
          {[-5.5, 4.5].map((dx, idx) => {
            const cx = pusat[0] + dx;
            const cy = pusat[1] - (idx === 0 ? 1 : -1.5);
            return (
              <g key={idx}>
                <rect x={cx - 4.2} y={cy - 14} width="8.4" height="13" rx="3" fill={warna[1]} stroke={garis} strokeWidth={tebal} />
                <ellipse cx={cx} cy={cy - 14} rx="4.2" ry="1.8" fill={warna[0]} stroke={garis} strokeWidth="0.6" />
                <rect x={cx - 2} y={cy - 18.5} width="4" height="4.5" rx="1" fill={warna[0]} stroke={garis} strokeWidth="0.6" />
                <rect x={cx - 2.4} y={cy - 20} width="4.8" height="2" rx="0.8" fill={warna[2]} />
              </g>
            );
          })}
        </g>
      ) : bentuk === "gulungan" ? (
        <g>
          {/* Gulungan plastik / pak silinder dengan lubang inti tengah */}
          {[-4.5, 4.5].map((dx, idx) => {
            const cx = pusat[0] + dx;
            const cy = pusat[1] - (idx === 0 ? 2 : 0);
            return (
              <g key={idx}>
                <path
                  d={`M${cx - 5.5} ${cy - 14}v12a5.5 2.5 0 0 0 11 0v-12z`}
                  fill={warna[1]}
                  stroke={garis}
                  strokeWidth={tebal}
                />
                <ellipse cx={cx} cy={cy - 14} rx="5.5" ry="2.5" fill={warna[0]} stroke={garis} strokeWidth={tebal} />
                <ellipse cx={cx} cy={cy - 14} rx="2" ry="0.9" fill="#141416" />
              </g>
            );
          })}
        </g>
      ) : (
        <g>
          <KotakIso x={x} y={y} z={z} a={0.76} b={0.76} c={h} warna={warna} sorot={sorot} />
          {/* Garis lakban tipis di tutup kardus */}
          <line
            x1={iso(x + 0.1, y + 0.38, z + h)[0]}
            y1={iso(x + 0.1, y + 0.38, z + h)[1]}
            x2={iso(x + 0.66, y + 0.38, z + h)[0]}
            y2={iso(x + 0.66, y + 0.38, z + h)[1]}
            stroke={warna[2]}
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
        </g>
      )}

      {/* Penanda sorot hasil pencarian / item terpilih */}
      {sorot && (
        <g aria-hidden="true">
          <ellipse
            cx={pusat[0]}
            cy={pusat[1] + 2}
            rx="15"
            ry="6.5"
            fill="none"
            stroke="#facc15"
            strokeWidth="1.8"
          />
          <path
            d={`M${atas[0]} ${atas[1] - 2}l-5-8h10z`}
            fill="#facc15"
            stroke="#0a0a0c"
            strokeWidth="0.9"
          />
        </g>
      )}
    </>
  );
}

function buatPosisiSlot(zona: ZonaRak): { x: number; y: number; z: number; h: number; tingkat: number }[] {
  const hasil: { x: number; y: number; z: number; h: number; tingkat: number }[] = [];
  const jumlahPerTingkat = Math.max(2, Math.floor(zona.panjang));
  // Urutkan slot produk dari tingkat paling atas agar barang kritis (merah/kuning) langsung terlihat jelas
  for (let t = zona.tingkat - 1; t >= 0; t--) {
    const z = t * 1.02 + 0.28;
    for (let i = 0; i < jumlahPerTingkat; i++) {
      hasil.push({
        x: zona.x + (zona.arahY ? 0.16 : i * (zona.panjang / jumlahPerTingkat) + 0.14),
        y: zona.y + (zona.arahY ? i * (zona.panjang / jumlahPerTingkat) + 0.14 : 0.16),
        z,
        h: 0.56 + ((i + t) % 2) * 0.14,
        tingkat: t,
      });
    }
  }
  return hasil;
}

function RakIsometrik({
  zona,
  kelompok,
  statusRobot,
  sorotId,
  padaHover,
  padaKeluarHover,
  padaKlikProduk,
  padaBukaDaftar,
}: {
  zona: ZonaRak;
  kelompok?: KelompokKategori;
  statusRobot: StatusRobot;
  sorotId: string | null;
  padaHover: (item: Produk) => void;
  padaKeluarHover: () => void;
  padaKlikProduk: (item: Produk) => void;
  padaBukaDaftar: (kelompok: KelompokKategori) => void;
}) {
  const w = zona.arahY ? 1.08 : zona.panjang;
  const d = zona.arahY ? zona.panjang : 1.08;
  const posisiSlot = useMemo(() => buatPosisiSlot(zona), [zona]);
  const produkTampil = kelompok?.tampil ?? [];
  const label = iso(...zona.labelPos);

  function padaTombolKeyboard(event: KeyboardEvent<SVGGElement>, aksi: () => void) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      aksi();
    }
  }

  return (
    <g>
      {/* Tiang belakang rak */}
      <g aria-hidden="true">
        <KotakIso x={zona.x - 0.04} y={zona.y - 0.04} z={0} a={0.09} b={0.09} c={zona.tingkat * 1.02 + 0.18} warna={WARNA_BESI} />
      </g>

      {/* Papan rak & isi barang per tingkat (digambar dari bawah ke atas untuk urutan kedalaman isometrik) */}
      {Array.from({ length: zona.tingkat }, (_, t) => {
        const zPapan = t * 1.02 + 0.16;
        const jumlahPerTingkat = Math.max(2, Math.floor(zona.panjang));
        const barisPrioritas = zona.tingkat - 1 - t;
        const indeksAwal = barisPrioritas * jumlahPerTingkat;
        return (
          <g key={t}>
            <g aria-hidden="true">
              <KotakIso x={zona.x} y={zona.y} z={zPapan} a={w} b={d} c={0.11} warna={WARNA_BESI} />
            </g>
            {posisiSlot.slice(indeksAwal, indeksAwal + jumlahPerTingkat).map((slot, offset) => {
              const idxGlobal = indeksAwal + offset;
              const produk = produkTampil[idxGlobal];
              if (!produk) return null;
              const statusStok = hitungStatusStok(produk);
              const bentuk = tentukanBentukBarang(produk);
              const warna =
                statusStok === "habis"
                  ? statusRobot === "selesai"
                    ? WARNA_KUNING
                    : WARNA_MERAH
                  : statusStok === "menipis"
                    ? WARNA_KUNING
                    : WARNA_KREM;
              const aktif = sorotId === produk.id;
              return (
                <g
                  key={produk.id}
                  role="button"
                  tabIndex={0}
                  data-bentuk={bentuk}
                  data-sorot={aktif ? "true" : undefined}
                  aria-label={`Siapkan perintah restok ${produk.nama}, sisa ${produk.stok} ${produk.satuan}`}
                  onPointerEnter={() => padaHover(produk)}
                  onPointerLeave={padaKeluarHover}
                  onFocus={() => padaHover(produk)}
                  onBlur={padaKeluarHover}
                  onClick={() => padaKlikProduk(produk)}
                  onKeyDown={(e) => padaTombolKeyboard(e, () => padaKlikProduk(produk))}
                  className="cursor-pointer focus:outline-none"
                >
                  <title>{`${produk.nama} (${produk.stok}/${produk.stok_minimum} ${produk.satuan})`}</title>
                  <ObjekBarangIso
                    bentuk={bentuk}
                    x={slot.x}
                    y={slot.y}
                    z={slot.z}
                    h={slot.h}
                    warna={warna}
                    sorot={aktif}
                  />
                </g>
              );
            })}
          </g>
        );
      })}

      {/* Tiang depan rak */}
      <g aria-hidden="true">
        {([
          [0, d],
          [w, 0],
          [w, d],
        ] as const).map(([dx, dy], idx) => (
          <KotakIso
            key={idx}
            x={zona.x + dx - 0.04}
            y={zona.y + dy - 0.04}
            z={0}
            a={0.09}
            b={0.09}
            c={zona.tingkat * 1.02 + 0.18}
            warna={WARNA_BESI}
          />
        ))}
      </g>

      {/* Papan nama kategori + lencana "+N lagi" jika barang kategori tidak muat */}
      {kelompok && (
        <g transform={`translate(${label[0]}, ${label[1]})`}>
          <rect
            x={-52}
            y={-15}
            width={104}
            height={20}
            rx={6}
            fill={kelompok.dipilih ? "#28220c" : "#141416"}
            stroke="#facc15"
            strokeOpacity={kelompok.dipilih ? "0.95" : "0.45"}
            strokeWidth={kelompok.dipilih ? "1.6" : "1"}
          />
          <text
            x={0}
            y={-1.5}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fill="#facc15"
          >
            {kelompok.kategori.length > 14 ? `${kelompok.kategori.slice(0, 13)}…` : kelompok.kategori}
          </text>
          {kelompok.sisa > 0 && (
            <g
              role="button"
              tabIndex={0}
              aria-label={`Lihat ${kelompok.sisa} barang lainnya di kategori ${kelompok.kategori}`}
              onClick={() => padaBukaDaftar(kelompok)}
              onKeyDown={(e) => padaTombolKeyboard(e, () => padaBukaDaftar(kelompok))}
              transform="translate(56, -15)"
              className="cursor-pointer focus:outline-none"
            >
              <rect width="48" height="20" rx="6" fill="#facc15" />
              <text x="24" y="13.5" textAnchor="middle" fontSize="10" fontWeight="800" fill="#0a0a0c">
                +{kelompok.sisa} lagi
              </text>
            </g>
          )}
        </g>
      )}
    </g>
  );
}

function KepalaRobotMini({ status, gerak }: { status: StatusRobot; gerak: boolean }) {
  const kelas = gerak ? `adegan-${status}` : "adegan-diam";
  return (
    <svg viewBox="0 0 110 92" aria-hidden="true" className={`size-14 shrink-0 ${kelas}`} data-status={status}>
      <defs>
        <radialGradient id="mini-p" cx="35%" cy="28%" r="80%">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".55" stopColor="#e4e4e7" />
          <stop offset="1" stopColor="#71717a" />
        </radialGradient>
        <radialGradient id="mini-k" cx="35%" cy="28%" r="80%">
          <stop offset="0" stopColor="#fef9c3" />
          <stop offset=".45" stopColor="#facc15" />
          <stop offset="1" stopColor="#854d0e" />
        </radialGradient>
        <radialGradient id="mini-h" cx="40%" cy="30%" r="80%">
          <stop offset="0" stopColor="#3f3f46" />
          <stop offset="1" stopColor="#050506" />
        </radialGradient>
      </defs>
      <g transform="translate(55, 52) scale(0.45)" className="robot-kepala" style={{ transformOrigin: "0px 10px" }}>
        <ellipse cx="0" cy="0" rx="94" ry="76" fill="url(#mini-p)" />
        <ellipse cx="0" cy="6" rx="70" ry="47" fill="url(#mini-h)" />
        {status === "gagal" ? (
          <g stroke="#fb7185" strokeWidth="7" strokeLinecap="round">
            <path d="M-36 -8l22 22M-14 -8l-22 22" />
            <path d="M14 -8l22 22M36 -8l-22 22" />
          </g>
        ) : status === "selesai" ? (
          <g stroke="#86efac" strokeWidth="7" fill="none" strokeLinecap="round">
            <path d="M-40 6q14-18 28 0" />
            <path d="M12 6q14-18 28 0" />
            <path d="M-16 26q16 14 32 0" />
          </g>
        ) : (
          <g className="robot-kedip" style={{ transformOrigin: "0px 2px" }} fill="#fde047">
            <ellipse cx="-26" cy="2" rx="11" ry="15" />
            <ellipse cx="26" cy="2" rx="11" ry="15" />
          </g>
        )}
        <circle cx="-94" cy="4" r="19" fill="url(#mini-k)" />
        <circle cx="94" cy="4" r="19" fill="url(#mini-k)" />
        <path d="M-66 -52q66-62 132 0q-66-18-132 0z" fill="url(#mini-k)" />
        <path d="M26 -62q46-6 66 18q-30-8-58 0z" fill="#ca8a04" />
        <circle cx="0" cy="-86" r="8" fill="url(#mini-k)" />
      </g>
    </svg>
  );
}

export default function AdeganWarung({
  status,
  mode = "penuh",
  langkah,
  pesanError,
  pilihPerintah,
  produkAwal,
  children,
}: Properti) {
  const bisaAnimasi = useBisaAnimasi();
  const { data } = useDataAdmin<Produk[]>("/api/produk");
  const daftarProduk = produkAwal ?? data;

  const wadahRef = useRef<HTMLDivElement>(null);
  const gulirRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const wajahRef = useRef<SVGGElement>(null);

  const [terlihat, aturTerlihat] = useState(true);
  const [hoverProduk, aturHoverProduk] = useState<Produk | null>(null);
  const [terpilihProduk, aturTerpilihProduk] = useState<Produk | null>(null);
  const [kategoriPilihan, aturKategoriPilihan] = useState<string | null>(null);
  const [kategoriDialog, aturKategoriDialog] = useState<string | null>(null);
  const [kataCari, aturKataCari] = useState("");
  const [bukaHasilCari, aturBukaHasilCari] = useState(false);
  const [bukaRak, aturBukaRak] = useState(false);

  // Di layar sempit (HP), pusatkan guliran awal ke area robot & lorong tengah
  useEffect(() => {
    const el = gulirRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    el.scrollLeft = Math.round((el.scrollWidth - el.clientWidth) / 2);
  }, []);

  // Hentikan animasi otomatis saat di luar viewport atau tab tersembunyi
  useEffect(() => {
    const elemen = wadahRef.current;
    if (!elemen || typeof IntersectionObserver === "undefined") return;
    let diLayar = true;
    const perbarui = () => aturTerlihat(diLayar && !document.hidden);
    const pengamat = new IntersectionObserver(
      (entri) => {
        diLayar = entri.some((item) => item.isIntersecting);
        perbarui();
      },
      { threshold: 0.05 },
    );
    pengamat.observe(elemen);
    document.addEventListener("visibilitychange", perbarui);
    return () => {
      pengamat.disconnect();
      document.removeEventListener("visibilitychange", perbarui);
    };
  }, []);

  const gerakAktif = bisaAnimasi && terlihat;

  // Daftar semua kategori dibentuk otomatis dari data produk, urut dari habis/menipis terbanyak
  const semuaKategori = useMemo<DataKategori[]>(() => {
    if (!daftarProduk || daftarProduk.length === 0) return [];
    const peta = new Map<string, Produk[]>();
    for (const item of daftarProduk) {
      const kat = item.kategori?.trim() || "Lainnya";
      const daftar = peta.get(kat);
      if (daftar) daftar.push(item);
      else peta.set(kat, [item]);
    }
    return [...peta.entries()]
      .map(([kategori, items]) => {
        const produk = [...items].sort((a, b) => {
          const ra = peringkatStok(hitungStatusStok(a));
          const rb = peringkatStok(hitungStatusStok(b));
          if (ra !== rb) return ra - rb;
          return a.stok / Math.max(1, a.stok_minimum) - b.stok / Math.max(1, b.stok_minimum);
        });
        let jumlahHabis = 0;
        let jumlahMenipis = 0;
        for (const p of produk) {
          const s = hitungStatusStok(p);
          if (s === "habis") jumlahHabis++;
          else if (s === "menipis") jumlahMenipis++;
        }
        return {
          kategori,
          produk,
          jumlahHabis,
          jumlahMenipis,
          jumlahKritis: jumlahHabis + jumlahMenipis,
        };
      })
      .sort(
        (a, b) =>
          b.jumlahKritis - a.jumlahKritis ||
          b.jumlahHabis - a.jumlahHabis ||
          b.produk.length - a.produk.length ||
          a.kategori.localeCompare(b.kategori, "id-ID"),
      );
  }, [daftarProduk]);

  // Maksimal 6 area rak ditampilkan sekaligus; kategori yang dipilih user (atau hasil pencarian) selalu masuk ke 6 area
  const kelompokKategori = useMemo<KelompokKategori[]>(() => {
    if (semuaKategori.length === 0) return [];
    let terpilih = semuaKategori.slice(0, MAKS_ZONA);
    const fokusKategori =
      kategoriPilihan && semuaKategori.some((k) => k.kategori === kategoriPilihan)
        ? kategoriPilihan
        : null;

    if (fokusKategori && !terpilih.some((k) => k.kategori === fokusKategori)) {
      const target = semuaKategori.find((k) => k.kategori === fokusKategori)!;
      terpilih = [target, ...terpilih.slice(0, MAKS_ZONA - 1)];
    }

    return terpilih.map((item, idx) => {
      const zona = ZONA_RAK[idx];
      let tampil = item.produk.slice(0, zona.maksSlot);
      // Jika barang hasil pencarian berada di luar kapasitas slot rak, promosikan agar sorotannya langsung tampak di rak
      if (
        terpilihProduk &&
        (terpilihProduk.kategori?.trim() || "Lainnya") === item.kategori &&
        !tampil.some((p) => p.id === terpilihProduk.id)
      ) {
        const ada = item.produk.find((p) => p.id === terpilihProduk.id);
        if (ada && tampil.length > 0) {
          tampil = [...tampil.slice(0, Math.max(0, zona.maksSlot - 1)), ada];
        }
      }
      return {
        kategori: item.kategori,
        produk: item.produk,
        zona,
        tampil,
        sisa: Math.max(0, item.produk.length - tampil.length),
        dipilih: fokusKategori === item.kategori,
      };
    });
  }, [semuaKategori, kategoriPilihan, terpilihProduk]);

  const petaZona = useMemo(() => {
    const peta = new Map<string, KelompokKategori>();
    for (const k of kelompokKategori) peta.set(k.zona.id, k);
    return peta;
  }, [kelompokKategori]);

  const kelompokDialogAktif = useMemo(
    () => semuaKategori.find((k) => k.kategori === kategoriDialog) ?? null,
    [semuaKategori, kategoriDialog],
  );

  // Pencarian barang (dibatasi MAKS_HASIL_CARI agar tetap ringan meski produk ratusan)
  const hasilCari = useMemo(() => {
    const q = kataCari.trim().toLocaleLowerCase("id-ID");
    if (!q || !daftarProduk) return [];
    const cocok: Produk[] = [];
    for (const item of daftarProduk) {
      if (
        item.nama.toLocaleLowerCase("id-ID").includes(q) ||
        (item.kategori ?? "").toLocaleLowerCase("id-ID").includes(q)
      ) {
        cocok.push(item);
        if (cocok.length >= MAKS_HASIL_CARI) break;
      }
    }
    return cocok;
  }, [kataCari, daftarProduk]);

  const adaKritis = useMemo(
    () => (daftarProduk ?? []).some((p) => hitungStatusStok(p) !== "aman"),
    [daftarProduk],
  );

  const adaKarung = useMemo(
    () => (daftarProduk ?? []).some((p) => tentukanBentukBarang(p) === "karung"),
    [daftarProduk],
  );

  const infoProduk = hoverProduk ?? terpilihProduk;
  const langkahTerakhir = langkah?.at(-1) ?? null;
  const dialogLangkah =
    status === "berjalan" && langkahTerakhir
      ? (langkahTerakhir.tool && DIALOG_TOOL[langkahTerakhir.tool]) || langkahTerakhir.teks || TEKS_STATUS.berjalan.dialog
      : null;

  const teksDialog =
    status === "gagal" && pesanError
      ? pesanError.length > 48
        ? `${pesanError.slice(0, 45)}…`
        : pesanError
      : dialogLangkah ?? TEKS_STATUS[status].dialog;

  function klikBarang(item: Produk) {
    aturTerpilihProduk(item);
    aturKategoriDialog(null);
    pilihPerintah?.(`Cek stok ${item.nama} dan bandingkan harga Agen termurah`);
  }

  function pilihHasilCari(item: Produk) {
    const kat = item.kategori?.trim() || "Lainnya";
    aturTerpilihProduk(item);
    aturKategoriPilihan(kat);
    aturKataCari(item.nama);
    aturBukaHasilCari(false);
    aturKategoriDialog(null);
  }

  // Muka robot mengikuti kursor desktop tanpa setState per gerakan mouse
  function padaGerakPointer(event: PointerEvent<SVGSVGElement>) {
    if (!gerakAktif || event.pointerType !== "mouse") return;
    const svg = svgRef.current;
    const wajah = wajahRef.current;
    if (!svg || !wajah) return;
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const nx = Math.max(-0.5, Math.min(0.5, (event.clientX - r.left) / r.width - 0.5));
    const ny = Math.max(-0.5, Math.min(0.5, (event.clientY - r.top) / r.height - 0.45));
    wajah.setAttribute("transform", `translate(${(nx * 18).toFixed(1)}, ${(ny * 13).toFixed(1)})`);
  }

  function padaKeluarPointer() {
    wajahRef.current?.setAttribute("transform", "translate(0, 0)");
  }

  const kelasAnimasi = gerakAktif ? `adegan-${status}` : "adegan-diam";
  // Posisi robot di lorong tengah lega, ~55% ukuran sebelumnya (~90px) tanpa menutupi rak/papan nama
  const asalRobot = iso(9.2, 4.5, 0);

  const panggungGrosir = (
    <div
      ref={wadahRef}
      data-status={status}
      className="kartu relative overflow-hidden border-aksen/35 bg-[#0a0a0c]"
    >
      {/* Bilah kontrol atas: pencarian barang + deretan tombol kategori yang bisa digeser */}
      {daftarProduk && daftarProduk.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-garis bg-permukaan px-3 py-2">
          <div
            className="relative w-full sm:w-52"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                aturBukaHasilCari(false);
              }
            }}
          >
            <input
              type="search"
              aria-label="Cari barang di rak"
              value={kataCari}
              onChange={(e) => {
                aturKataCari(e.target.value);
                aturBukaHasilCari(true);
              }}
              onFocus={() => aturBukaHasilCari(true)}
              placeholder="Cari barang di rak…"
              className="h-8 w-full rounded-lg border border-garis bg-latar px-2.5 text-xs text-tinta placeholder:text-zinc-500 focus:border-aksen focus:outline-none"
            />
            {bukaHasilCari && kataCari.trim() !== "" && (
              <div
                role="listbox"
                aria-label="Hasil pencarian barang di rak"
                className="absolute top-9 right-0 left-0 z-30 max-h-56 overflow-y-auto rounded-xl border border-aksen/45 bg-permukaan p-1.5 shadow-2xl"
              >
                {hasilCari.length === 0 ? (
                  <p className="px-2 py-1.5 text-xs text-redup">Barang tidak ditemukan.</p>
                ) : (
                  hasilCari.map((item) => {
                    const s = hitungStatusStok(item);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={terpilihProduk?.id === item.id}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => pilihHasilCari(item)}
                        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors hover:bg-halus"
                      >
                        <span className="min-w-0 truncate">
                          <span className="font-semibold text-tinta">{item.nama}</span>
                          <span className="ml-1.5 text-[11px] text-redup">{item.kategori}</span>
                        </span>
                        <span
                          className={`shrink-0 font-mono text-[11px] font-bold ${
                            s === "habis" ? "text-bahaya" : s === "menipis" ? "text-aksen" : "text-sukses"
                          }`}
                        >
                          {item.stok}/{item.stok_minimum}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          <div
            role="group"
            aria-label="Pilih kategori rak"
            className="gulir-sembunyi flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto"
          >
            <button
              type="button"
              aria-pressed={kategoriPilihan === null}
              onClick={() => aturKategoriPilihan(null)}
              className={`min-h-7 shrink-0 cursor-pointer rounded-lg border px-2.5 text-[11px] font-bold transition-colors ${
                kategoriPilihan === null
                  ? "border-aksen bg-aksen text-di-aksen"
                  : "border-garis bg-latar text-redup hover:text-tinta"
              }`}
            >
              Prioritas ({Math.min(semuaKategori.length, MAKS_ZONA)}/{semuaKategori.length})
            </button>
            {semuaKategori.map((kat) => {
              const aktif = kategoriPilihan === kat.kategori;
              return (
                <button
                  key={kat.kategori}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => aturKategoriPilihan(aktif ? null : kat.kategori)}
                  className={`inline-flex min-h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
                    aktif
                      ? "border-aksen bg-aksen-muda text-aksen"
                      : "border-garis bg-latar text-tinta hover:border-zinc-500"
                  }`}
                >
                  {kat.jumlahHabis > 0 ? (
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-bahaya" />
                  ) : kat.jumlahMenipis > 0 ? (
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-aksen" />
                  ) : null}
                  <span>{kat.kategori}</span>
                  <span className="font-mono text-[10px] opacity-70">{kat.produk.length}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Wadah scroll horizontal di HP (tinggi 280px), seluruh lantai terlihat di desktop 1280x600 */}
      <div ref={gulirRef} className="gulir-sembunyi relative overflow-x-auto bg-[#0a0a0c] sm:overflow-x-hidden">
        <svg
          ref={svgRef}
          viewBox="0 0 840 360"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={`Interior grosir isometrik dan robot asisten berstatus ${TEKS_STATUS[status].lencana}`}
          onPointerMove={padaGerakPointer}
          onPointerLeave={padaKeluarPointer}
          className={`block h-[280px] min-w-[680px] select-none sm:h-[324px] sm:w-full sm:min-w-0 lg:h-[330px] xl:h-[360px] ${kelasAnimasi}`}
        >
          <defs>
            <radialGradient id="robot-putih" cx="35%" cy="28%" r="80%">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset=".55" stopColor="#e4e4e7" />
              <stop offset="1" stopColor="#71717a" />
            </radialGradient>
            <radialGradient id="robot-kuning" cx="35%" cy="28%" r="80%">
              <stop offset="0" stopColor="#fef9c3" />
              <stop offset=".45" stopColor="#facc15" />
              <stop offset="1" stopColor="#854d0e" />
            </radialGradient>
            <radialGradient id="robot-layar" cx="40%" cy="30%" r="80%">
              <stop offset="0" stopColor="#3f3f46" />
              <stop offset="1" stopColor="#050506" />
            </radialGradient>
          </defs>

          {/* Lantai berpetak (statis) */}
          <g aria-hidden="true">
            <polygon
              points={titik([
                [0, 0, 0],
                [15, 0, 0],
                [15, 12.5, 0],
                [0, 12.5, 0],
              ])}
              fill="#1b1b20"
              stroke="#0a0a0c"
              strokeWidth="0.9"
            />
            {/* Jalur lorong tengah tempat robot meluncur */}
            <polygon
              points={titik([
                [1.8, 2.0, 0],
                [13.4, 2.0, 0],
                [13.4, 5.1, 0],
                [1.8, 5.1, 0],
              ])}
              fill="#222229"
              opacity="0.7"
            />
            {[2, 4, 6, 8, 10, 12, 14].map((x) => {
              const a = iso(x, 0, 0);
              const b = iso(x, 12.5, 0);
              return <line key={`gx-${x}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#27272f" strokeWidth="1" />;
            })}
            {[2, 4, 6, 8, 10, 12].map((y) => {
              const a = iso(0, y, 0);
              const b = iso(15, y, 0);
              return <line key={`gy-${y}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#27272f" strokeWidth="1" />;
            })}

            {/* Dua dinding interior (statis) */}
            <polygon
              points={titik([
                [0, 0, 0],
                [15, 0, 0],
                [15, 0, 3.7],
                [0, 0, 3.7],
              ])}
              fill="#17171b"
              stroke="#0a0a0c"
              strokeWidth="0.9"
            />
            <polygon
              points={titik([
                [0, 0, 0],
                [0, 12.5, 0],
                [0, 12.5, 3.7],
                [0, 0, 3.7],
              ])}
              fill="#131316"
              stroke="#0a0a0c"
              strokeWidth="0.9"
            />
            {/* Lis kuning tipis atas dinding */}
            <polyline
              points={`${iso(0, 12.5, 3.65).join(",")} ${iso(0, 0, 3.65).join(",")} ${iso(15, 0, 3.65).join(",")}`}
              fill="none"
              stroke="#facc15"
              strokeOpacity="0.28"
              strokeWidth="2"
            />
          </g>

          {/* 4 Rak di sepanjang dinding belakang (lapisan belakang) */}
          {ZONA_RAK.slice(0, 4).map((zona) => (
            <RakIsometrik
              key={zona.id}
              zona={zona}
              kelompok={petaZona.get(zona.id)}
              statusRobot={status}
              sorotId={infoProduk?.id ?? null}
              padaHover={aturHoverProduk}
              padaKeluarHover={() => aturHoverProduk(null)}
              padaKlikProduk={klikBarang}
              padaBukaDaftar={(k) => aturKategoriDialog(k.kategori)}
            />
          ))}

          {/* ROBOT BULAT BERVOLUME 3D DI LORONG TENGAH (~90px, menempel lantai lorong) */}
          <g transform={`translate(${asalRobot[0]}, ${asalRobot[1]})`}>
            <g className="robot-gerak">
              <g transform="translate(-52, -91.5) scale(0.26)">
                {/* Bayangan menempel di lantai lorong (z=0) */}
                <ellipse
                  className="robot-bayangan"
                  cx="200"
                  cy="352"
                  rx="62"
                  ry="11"
                  fill="#050506"
                  opacity=".55"
                />
                <ellipse
                  className="robot-bayangan"
                  cx="200"
                  cy="352"
                  rx="50"
                  ry="8"
                  fill="#facc15"
                  opacity=".22"
                />
                <g className="robot-melayang">
                  {/* Alas melayang kuning */}
                  <ellipse cx="200" cy="312" rx="38" ry="13" fill="url(#robot-kuning)" />
                  {/* Badan bulat */}
                  <path d="M140 196q60-30 120 0q14 96-60 108q-74-12-60-108z" fill="url(#robot-putih)" />
                  {/* Rompi kuning & saku */}
                  <path d="M162 214q38 12 76 0l8 58q-46 28-92 0z" fill="url(#robot-kuning)" />
                  <path d="M181 248q0-6 6-6h26q6 0 6 6v14q0 6-6 6h-26q-6 0-6-6z" fill="#a16207" />
                  {/* Leher */}
                  <ellipse cx="200" cy="189" rx="34" ry="11" fill="#52525b" />

                  {/* Lengan kiri membawa kardus isometrik */}
                  <path d="M142 214q-42 16-34 52" stroke="url(#robot-putih)" strokeWidth="22" fill="none" strokeLinecap="round" />
                  <path d="M74 262l32-14 32 14-32 14z" fill="#fff8e7" />
                  <path d="M74 262l32 14v34l-32-14z" fill="#dfd5bc" />
                  <path d="M106 276l32-14v34l-32 14z" fill="#b5aa90" />
                  <circle cx="110" cy="268" r="15" fill="url(#robot-putih)" />

                  {/* Lengan kanan melambai */}
                  <g className="robot-lengan-kanan" style={{ transformOrigin: "262px 214px" }}>
                    <path d="M258 214q46 0 52-48" stroke="#d4d4d8" strokeWidth="22" fill="none" strokeLinecap="round" />
                    <circle cx="311" cy="161" r="17" fill="url(#robot-putih)" />
                  </g>

                  {/* Kepala bulat & topi kuning (miring saat gagal) */}
                  <g className="robot-kepala" style={{ transformOrigin: "200px 180px" }}>
                    <ellipse cx="200" cy="118" rx="94" ry="76" fill="url(#robot-putih)" />
                    <ellipse cx="200" cy="124" rx="70" ry="47" fill="url(#robot-layar)" />

                    {/* Wajah mengikuti kursor desktop (tanpa setState) */}
                    <g ref={wajahRef}>
                      {status === "gagal" ? (
                        <g stroke="#fb7185" strokeWidth="6" strokeLinecap="round">
                          <path d="M164 112l20 20M184 112l-20 20" />
                          <path d="M216 112l20 20M236 112l-20 20" />
                          <path d="M188 148q12-9 24 0" fill="none" />
                        </g>
                      ) : status === "selesai" ? (
                        <g stroke="#86efac" strokeWidth="6" fill="none" strokeLinecap="round">
                          <path d="M162 122q12-16 24 0" />
                          <path d="M214 122q12-16 24 0" />
                          <path d="M184 142q16 15 32 0" />
                        </g>
                      ) : (
                        <>
                          <g className="robot-kedip" style={{ transformOrigin: "200px 120px" }} fill="#fde047">
                            <ellipse cx="174" cy="120" rx="11" ry="15" />
                            <ellipse cx="226" cy="120" rx="11" ry="15" />
                          </g>
                          <path d="M186 143q14 13 28 0" stroke="#fde047" strokeWidth="5" fill="none" strokeLinecap="round" />
                        </>
                      )}
                    </g>

                    {/* Kilau kaca visor */}
                    <path d="M142 108q10-24 44-28" stroke="#ffffff" strokeWidth="7" opacity=".25" fill="none" strokeLinecap="round" />

                    {/* Telinga bulat kuning */}
                    <circle cx="106" cy="122" r="19" fill="url(#robot-kuning)" />
                    <circle cx="294" cy="122" r="19" fill="url(#robot-kuning)" />

                    {/* Topi kuning */}
                    <path d="M134 66q66-62 132 0q-66-18-132 0z" fill="url(#robot-kuning)" />
                    <path d="M226 56q46-6 66 18q-30-8-58 0z" fill="#ca8a04" />
                    <circle cx="200" cy="32" r="8" fill="url(#robot-kuning)" />
                  </g>
                </g>
              </g>
            </g>
          </g>

          {/* 2 Rak tengah di depan lorong (lapisan depan) */}
          {RAK_DEKOR_TENGAH.map((zona) => (
            <RakIsometrik
              key={zona.id}
              zona={zona}
              kelompok={petaZona.get(zona.id)}
              statusRobot={status}
              sorotId={infoProduk?.id ?? null}
              padaHover={aturHoverProduk}
              padaKeluarHover={() => aturHoverProduk(null)}
              padaKlikProduk={klikBarang}
              padaBukaDaftar={(k) => aturKategoriDialog(k.kategori)}
            />
          ))}

          {/* Area palet / karung lantai depan kiri (menyesuaikan kategori toko) */}
          <g aria-hidden="true">
            {TUMPUKAN_LANTAI.map(([x, y, z], idx) => (
              <KotakIso key={idx} x={x} y={y} z={z} a={0.96} b={0.86} c={0.54} warna={WARNA_KARUNG} />
            ))}
            <text
              x={iso(5.45, 12.15, 0)[0]}
              y={iso(5.45, 12.15, 0)[1]}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="#a8a8b3"
            >
              {adaKarung ? "Karung beras" : "Stok palet"}
            </text>
          </g>

          {/* Meja kasir depan kanan (statis) */}
          <g aria-hidden="true">
            <KotakIso x={9.8} y={9.1} z={0} a={3.5} b={1.2} c={1.08} warna={WARNA_BESI} />
            <KotakIso x={9.7} y={9.0} z={1.08} a={3.7} b={1.4} c={0.18} warna={WARNA_KUNING} />
            <KotakIso x={10.45} y={9.35} z={1.26} a={0.78} b={0.56} c={0.55} warna={WARNA_MONITOR} />
            <text
              x={iso(11.6, 11.4, 0)[0]}
              y={iso(11.6, 11.4, 0)[1]}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="700"
              fill="#a8a8b3"
            >
              Kasir
            </text>
          </g>

          {/* Gelembung status robot di pojok kanan atas adegan */}
          <g transform="translate(558, 16)">
            <rect
              width="266"
              height="34"
              rx="10"
              fill="#141416"
              fillOpacity="0.94"
              stroke={status === "gagal" ? "#fb7185" : status === "selesai" ? "#86efac" : "#facc15"}
              strokeWidth="1.25"
            />
            <text
              x="133"
              y="21"
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill={status === "gagal" ? "#fda4af" : "#f4f4f5"}
            >
              {teksDialog}
            </text>
          </g>
        </svg>

        {/* Tooltip mengambang nama lengkap barang saat hover / tap / hasil cari */}
        {infoProduk && (
          <div className="absolute top-3 left-3 z-10 flex items-center gap-2.5 rounded-xl border border-aksen/45 bg-permukaan/95 px-3 py-2 text-xs shadow-lg">
            <span
              aria-hidden="true"
              className={`size-2.5 shrink-0 rounded-full ${
                hitungStatusStok(infoProduk) === "habis"
                  ? "bg-bahaya"
                  : hitungStatusStok(infoProduk) === "menipis"
                    ? "bg-aksen"
                    : "bg-sukses"
              }`}
            />
            <div>
              <p className="font-bold text-tinta">{infoProduk.nama}</p>
              <p className="text-[11px] text-redup">
                {infoProduk.kategori} · Sisa{" "}
                <span className="font-mono font-bold text-aksen">
                  {infoProduk.stok}/{infoProduk.stok_minimum} {infoProduk.satuan}
                </span>
              </p>
            </div>
            {terpilihProduk?.id === infoProduk.id && pilihPerintah && (
              <button
                type="button"
                onClick={() => klikBarang(infoProduk)}
                className="ml-1 cursor-pointer rounded-md bg-aksen px-2 py-1 text-[10px] font-extrabold text-di-aksen"
              >
                Cek agen
              </button>
            )}
          </div>
        )}

        {/* Panel daftar barang kategori ketika "+N lagi" diklik */}
        {kelompokDialogAktif && (
          <div
            role="dialog"
            aria-label={`Daftar barang kategori ${kelompokDialogAktif.kategori}`}
            className="absolute inset-y-3 right-3 z-20 flex w-[min(19rem,calc(100%-1.5rem))] flex-col rounded-xl border border-aksen/45 bg-permukaan/95 p-3 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-garis pb-2">
              <p className="font-judul text-sm font-bold text-aksen">
                {kelompokDialogAktif.kategori} ({kelompokDialogAktif.produk.length})
              </p>
              <button
                type="button"
                onClick={() => aturKategoriDialog(null)}
                className="tombol-kedua min-h-7 px-2 text-xs"
              >
                Tutup
              </button>
            </div>
            <ul className="mt-2 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
              {kelompokDialogAktif.produk.slice(0, MAKS_ITEM_DIALOG).map((item) => {
                const s = hitungStatusStok(item);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => klikBarang(item)}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-garis bg-latar px-2.5 py-2 text-left text-xs transition-colors hover:border-aksen/60 hover:bg-halus"
                    >
                      <span className="truncate font-semibold text-tinta">{item.nama}</span>
                      <span
                        className={`shrink-0 font-mono text-[11px] font-bold ${
                          s === "habis" ? "text-bahaya" : s === "menipis" ? "text-aksen" : "text-sukses"
                        }`}
                      >
                        {item.stok}/{item.stok_minimum} {item.satuan}
                      </span>
                    </button>
                  </li>
                );
              })}
              {kelompokDialogAktif.produk.length > MAKS_ITEM_DIALOG && (
                <li className="px-2 py-1 text-[11px] text-redup">
                  +{kelompokDialogAktif.produk.length - MAKS_ITEM_DIALOG} barang lainnya. Gunakan kotak pencarian untuk menemukan barang spesifik.
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      {/* Bilah informasi bawah adegan + legenda warna */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-garis bg-permukaan px-3.5 py-2 text-xs">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-redup">
          {infoProduk ? (
            <span className="truncate font-semibold text-tinta">
              {infoProduk.nama}
              <span className="ml-1.5 font-mono text-aksen">
                {infoProduk.stok}/{infoProduk.stok_minimum} {infoProduk.satuan}
              </span>
            </span>
          ) : daftarProduk === null ? (
            <span>Memuat stok grosir…</span>
          ) : !adaKritis && daftarProduk.length > 0 ? (
            <span className="font-semibold text-sukses">Semua stok aman · arahkan atau ketuk barang untuk cek agen</span>
          ) : (
            <span>Arahkan atau ketuk barang di rak untuk lihat nama &amp; isi perintah</span>
          )}
          <span className="hidden items-center gap-2.5 text-[11px] sm:inline-flex">
            <span className="inline-flex items-center gap-1"><i aria-hidden="true" className="size-2 rounded-xs bg-[#fb7185]" />Habis</span>
            <span className="inline-flex items-center gap-1"><i aria-hidden="true" className="size-2 rounded-xs bg-[#facc15]" />Menipis</span>
            <span className="inline-flex items-center gap-1"><i aria-hidden="true" className="size-2 rounded-xs bg-[#fff8e7]" />Aman</span>
          </span>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
            status === "gagal"
              ? "bg-bahaya-latar text-bahaya"
              : status === "selesai"
                ? "bg-sukses/15 text-sukses"
                : status === "menunggu_persetujuan"
                  ? "bg-aksen text-di-aksen"
                  : "bg-aksen-muda text-aksen"
          }`}
        >
          {TEKS_STATUS[status].lencana}
        </span>
      </div>

      {children && (
        <div className="border-t border-garis bg-latar/80 p-3.5">
          {children}
        </div>
      )}
    </div>
  );

  if (mode === "mini") {
    return (
      <section aria-label="Adegan warung dan robot asisten" className="space-y-2.5">
        <div
          data-status={status}
          className="kartu flex min-h-[88px] items-center gap-3 border-garis bg-[#12100a] px-3.5 py-2.5"
        >
          <KepalaRobotMini status={status} gerak={gerakAktif} />
          <div className="min-w-0 flex-1 space-y-1">
            <span
              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                status === "gagal"
                  ? "bg-bahaya-latar text-bahaya"
                  : status === "selesai"
                    ? "bg-sukses/15 text-sukses"
                    : status === "menunggu_persetujuan"
                      ? "bg-aksen text-di-aksen"
                      : "bg-aksen-muda text-aksen"
              }`}
            >
              {TEKS_STATUS[status].lencana}
            </span>
            <p className="rounded-xl border border-garis bg-permukaan px-2.5 py-1.5 text-xs font-semibold text-tinta">
              {teksDialog}
            </p>
          </div>
          <button
            type="button"
            aria-expanded={bukaRak}
            onClick={() => aturBukaRak((lama) => !lama)}
            className="tombol-kedua min-h-10 shrink-0 px-3 text-xs text-aksen"
          >
            {bukaRak ? "Tutup rak" : "Lihat rak"}
          </button>
        </div>

        {bukaRak && panggungGrosir}
      </section>
    );
  }

  return (
    <section aria-label="Adegan warung dan robot asisten" className="w-full">
      {panggungGrosir}
    </section>
  );
}
