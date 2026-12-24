const formatAngka = new Intl.NumberFormat("id-ID");
const formatHariWIB = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const formatWaktuWIB = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function formatRupiah(jumlah: number): string {
  return `Rp${formatAngka.format(jumlah)}`;
}

export function formatHari(iso: string): string {
  return formatHariWIB.format(new Date(iso));
}

export function formatTanggalWIB(iso: string): string {
  const bagian = formatWaktuWIB.formatToParts(new Date(iso));
  const ambil = (tipe: Intl.DateTimeFormatPartTypes) =>
    bagian.find(({ type }) => type === tipe)?.value ?? "";

  return `${ambil("day")} ${ambil("month")} ${ambil("year")}, ${ambil("hour")}.${ambil("minute")}`;
}
