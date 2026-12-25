import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "vitest";
import LandingWarung from "@/components/tampilan/LandingWarung";

afterEach(cleanup);

test("simulasi warung 3D di beranda bisa menjual barang, ganti kamera, bandingkan Agen, dan setujui restok", async () => {
  const pengguna = userEvent.setup();
  render(<LandingWarung />);

  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Kasir cepat untuk warung/);

  // Klik tombol preset kamera & mode cahaya pada diorama 3D
  await pengguna.click(screen.getByRole("button", { name: "Ikhtisar 3D" }));
  expect(screen.getByRole("button", { name: "Gudang Agen" })).toBeVisible();
  await pengguna.click(screen.getByRole("button", { name: /Cahaya:/ }));

  // Klik barang di rak 3D untuk mensimulasikan penjualan
  await pengguna.click(screen.getByRole("button", { name: /Jual 1 Gula 1kg/ }));
  expect(screen.getByText("Omzet simulasi").nextElementSibling).toHaveTextContent("Rp18.000");

  // Minta Asisten membandingkan Agen lalu setujui pesanan
  await pengguna.click(screen.getByRole("button", { name: /Minta Asisten bandingkan Agen/ }));
  await pengguna.click(screen.getByRole("button", { name: /Setujui & isi rak/ }));
  expect(screen.getByRole("status")).toHaveTextContent(/terisi penuh kembali/);

  // Tab peran dapat berpindah
  await pengguna.click(screen.getByRole("tab", { name: "Kasir" }));
  expect(screen.getByRole("heading", { name: /Catat penjualan tiga barang/ })).toBeVisible();
});

test("modul interaktif kasir, kalkulator Agen, dan gerbang persetujuan bekerja langsung di beranda", async () => {
  const pengguna = userEvent.setup();
  render(<LandingWarung />);

  // 1. Kasir interaktif -> tambah barang lalu catat transaksi
  const bagianKasir = screen.getByRole("region", { name: /Coba layar kasir/ });
  await pengguna.click(within(bagianKasir).getByRole("button", { name: /Tambah Gula Pasir 1kg/ }));
  await pengguna.click(within(bagianKasir).getByRole("button", { name: "Uang pas" }));
  await pengguna.click(within(bagianKasir).getByRole("button", { name: /Catat transaksi/ }));
  expect(within(bagianKasir).getByText(/siap dikirim ke WhatsApp/)).toBeVisible();

  // 2. Kalkulator perbandingan Agen -> preset belanja besar mengubah peringkat termurah
  const bagianAgen = screen.getByRole("region", { name: /Bandingkan harga grosir/ });
  await pengguna.click(within(bagianAgen).getByRole("button", { name: "Belanja grosir besar" }));
  expect(within(bagianAgen).getByText("Agen Berkah Grosir")).toBeVisible();
  expect(within(bagianAgen).getByText("Paling hemat")).toBeVisible();

  // 3. Gerbang persetujuan interaktif -> ubah jumlah lalu setujui
  const bagianPersetujuan = screen.getByRole("region", { name: /Asisten menghitung/ });
  await pengguna.click(within(bagianPersetujuan).getByRole("button", { name: "Ubah jumlah" }));
  await pengguna.click(within(bagianPersetujuan).getByRole("button", { name: /Tambah draf Beras Medium/ }));
  await pengguna.click(within(bagianPersetujuan).getByRole("button", { name: /Setujui draf/ }));
  expect(within(bagianPersetujuan).getByText(/disetujui pemilik dan diteruskan ke Agen Maju/)).toBeVisible();
});
