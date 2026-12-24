export const panel = "kartu min-w-0 p-4 text-tinta sm:p-5";
export const judulBagian = "font-judul text-xl font-extrabold text-tinta";
export const input = "kolom mt-1.5";
export const utama = "tombol-utama";
export const sekunder = "tombol-kedua";

export function JudulHalaman({ judul, deskripsi }: { judul: string; deskripsi: string }) {
  return (
    <header className="border-b border-garis pb-5">
      <h1 className="font-judul text-3xl font-extrabold tracking-tight sm:text-4xl">{judul}</h1>
      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-redup sm:text-base">{deskripsi}</p>
    </header>
  );
}

export function HasilSimpan({ hasil }: { hasil: { teks: string; gagal: boolean } | null }) {
  if (!hasil) return null;
  const warna = hasil.gagal ? "bg-bahaya-latar text-bahaya" : "bg-aksen-muda text-aksen";
  return <p role={hasil.gagal ? "alert" : "status"} className={"rounded-xl p-3 text-sm font-semibold " + warna}>{hasil.teks}</p>;
}
