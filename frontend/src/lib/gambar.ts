// Penyimpanan foto produk unggahan pemilik warung di browser (localStorage).
// Tidak mengubah kontrak backend; terisolasi per warung_id.
// shortcut: foto tersimpan lokal di browser; ganti ke endpoint unggah backend saat kontrak mendukung kolom foto_url.

const KUNCI_PENYIMPANAN = "arw:foto-produk:v1";
const ACARA_BERUBAH = "arw:foto-berubah";
const BATAS_BERKAS = 5 * 1024 * 1024;
const UKURAN_MAKS = 480;

type PetaFoto = Record<string, string>;

function rapikan(teks: string) {
  return teks.trim().toLocaleLowerCase("id-ID");
}

function kunciPenuh(warungId: string | null | undefined, kunci: string) {
  return `${warungId ? warungId.trim() : "umum"}::${rapikan(kunci)}`;
}

function bacaPeta(): PetaFoto {
  if (typeof window === "undefined") return {};
  try {
    const mentah = window.localStorage.getItem(KUNCI_PENYIMPANAN);
    if (!mentah) return {};
    const hasil: unknown = JSON.parse(mentah);
    return hasil && typeof hasil === "object" && !Array.isArray(hasil) ? (hasil as PetaFoto) : {};
  } catch {
    return {};
  }
}

function tulisPeta(peta: PetaFoto) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KUNCI_PENYIMPANAN, JSON.stringify(peta));
    window.dispatchEvent(new Event(ACARA_BERUBAH));
  } catch {
    throw new Error("Penyimpanan foto di browser penuh. Coba hapus beberapa foto lama.");
  }
}

export function validasiDataFoto(dataUrl: string) {
  return /^data:image\/(png|jpeg|jpg|webp|avif);base64,[A-Za-z0-9+/=]+$/.test(dataUrl);
}

export function bacaFotoProduk(kunci: string, warungId?: string | null): string | null {
  if (!kunci.trim()) return null;
  const peta = bacaPeta();
  const nilai = peta[kunciPenuh(warungId, kunci)] ?? (warungId ? peta[kunciPenuh(null, kunci)] : undefined);
  return typeof nilai === "string" && validasiDataFoto(nilai) ? nilai : null;
}

export function bacaFotoUntukBarang(
  kunciUtama: string | null | undefined,
  nama: string,
  warungId?: string | null,
): string | null {
  if (kunciUtama) {
    const dariKunci = bacaFotoProduk(kunciUtama, warungId);
    if (dariKunci) return dariKunci;
  }
  return bacaFotoProduk(nama, warungId);
}

export function simpanFotoProduk(kunci: string, dataUrl: string, warungId?: string | null) {
  if (!kunci.trim()) throw new Error("Kunci produk tidak boleh kosong.");
  if (!validasiDataFoto(dataUrl)) throw new Error("Format foto tidak didukung. Gunakan JPG, PNG, atau WebP.");
  const peta = bacaPeta();
  peta[kunciPenuh(warungId, kunci)] = dataUrl;
  tulisPeta(peta);
}

export function hapusFotoProduk(kunci: string, warungId?: string | null) {
  if (!kunci.trim()) return;
  const peta = bacaPeta();
  const k = kunciPenuh(warungId, kunci);
  if (!(k in peta)) return;
  delete peta[k];
  tulisPeta(peta);
}

export function langgananFotoProduk(berubah: () => void) {
  if (typeof window === "undefined") return () => {};
  const tangani = (event: Event) => {
    if (event.type === "storage" && (event as StorageEvent).key !== KUNCI_PENYIMPANAN) return;
    berubah();
  };
  window.addEventListener(ACARA_BERUBAH, tangani);
  window.addEventListener("storage", tangani);
  return () => {
    window.removeEventListener(ACARA_BERUBAH, tangani);
    window.removeEventListener("storage", tangani);
  };
}

export function inisialProduk(nama: string) {
  const kata = nama.trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) return "PR";
  if (kata.length === 1) return kata[0].slice(0, 2).toUpperCase();
  return `${kata[0][0]}${kata[1][0]}`.toUpperCase();
}

export async function siapkanFotoUnggahan(berkas: File): Promise<string> {
  if (!berkas.type.startsWith("image/")) {
    throw new Error("Pilih berkas gambar (JPG, PNG, atau WebP).");
  }
  if (berkas.size > BATAS_BERKAS) {
    throw new Error("Ukuran foto maksimal 5 MB.");
  }

  const dataMentah = await new Promise<string>((selesai, gagal) => {
    const pembaca = new FileReader();
    pembaca.onload = () => (typeof pembaca.result === "string" ? selesai(pembaca.result) : gagal(new Error("Gagal membaca berkas foto.")));
    pembaca.onerror = () => gagal(new Error("Gagal membaca berkas foto."));
    pembaca.readAsDataURL(berkas);
  });

  if (typeof document === "undefined" || typeof Image === "undefined") return dataMentah;

  return new Promise<string>((selesai) => {
    const img = new Image();
    img.onload = () => {
      try {
        const sisi = Math.min(img.width, img.height);
        const skala = Math.min(1, UKURAN_MAKS / Math.max(1, sisi));
        const lebar = Math.max(1, Math.round(sisi * skala));
        const kanvas = document.createElement("canvas");
        kanvas.width = lebar;
        kanvas.height = lebar;
        const konteks = kanvas.getContext("2d");
        if (!konteks) return selesai(dataMentah);
        const asalX = Math.floor((img.width - sisi) / 2);
        const asalY = Math.floor((img.height - sisi) / 2);
        konteks.drawImage(img, asalX, asalY, sisi, sisi, 0, 0, lebar, lebar);
        const hasil = kanvas.toDataURL("image/jpeg", 0.82);
        selesai(validasiDataFoto(hasil) ? hasil : dataMentah);
      } catch {
        selesai(dataMentah);
      }
    };
    img.onerror = () => selesai(dataMentah);
    img.src = dataMentah;
  });
}
