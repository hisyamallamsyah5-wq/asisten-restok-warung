import type { Laporan, RingkasanLaporan } from "@/lib/types";

const daftar: Laporan[] = [
  {
    id: "40af0d0e-56ea-4dda-a9fd-dfc26963be21",
    periode_mulai: "2026-12-21",
    periode_selesai: "2026-12-24",
    dibuat_pada: "2026-12-24T03:30:00Z",
    isi: `## Ringkasan penjualan

Omzet tercatat **Rp1.450.000** dari **58 transaksi**, dengan laba kotor **Rp320.000**.

## Rincian omzet

| Kategori | Omzet |
| --- | ---: |
| Sembako | Rp980.000 |
| Minuman | Rp270.000 |
| Makanan ringan | Rp200.000 |
| **Total** | **Rp1.450.000** |

## Stok yang perlu ditinjau

- Telur ayam tersisa 3 butir, di bawah stok minimum 12 butir.
- Cek kembali stok barang dengan penjualan tertinggi sebelum belanja berikutnya.`,
  },
  {
    id: "ac489c34-1b48-403b-ba4b-b855809cd656",
    periode_mulai: "2026-12-14",
    periode_selesai: "2026-12-20",
    dibuat_pada: "2026-12-21T01:00:00Z",
    isi: `## Ringkasan penjualan

Omzet tercatat **Rp2.520.000** dari **84 transaksi**, dengan laba kotor **Rp530.000**.

## Rincian omzet

| Kategori | Omzet |
| --- | ---: |
| Sembako | Rp1.700.000 |
| Minuman | Rp490.000 |
| Makanan ringan | Rp330.000 |
| **Total** | **Rp2.520.000** |`,
  },
];

export function responsLaporanMock(path: string, demo: boolean) {
  const laporan = demo ? daftar : [];
  if (path === "/api/laporan") {
    return Response.json(laporan.map(({ id, periode_mulai, periode_selesai, dibuat_pada }): RingkasanLaporan =>
      ({ id, periode_mulai, periode_selesai, dibuat_pada })));
  }
  const id = decodeURIComponent(path.slice("/api/laporan/".length));
  const detail = laporan.find((item) => item.id === id);
  return detail ? Response.json(detail) : Response.json({ error: "Laporan tidak ditemukan" }, { status: 404 });
}
