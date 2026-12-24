import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import PengelolaPage from "@/app/pengelola/page";
import AgenWarungPage from "@/app/admin/agen/page";
import { api } from "@/lib/api";
import pengelola from "@/mock/akun-pengelola.json";
import pemilik from "@/mock/akun.json";

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.cookie = "sesi=; Path=/; Max-Age=0";
  vi.unstubAllEnvs();
});

async function masuk(akun: typeof pemilik) {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "1");
  await api("/api/auth/login", { method: "POST", body: JSON.stringify(akun) });
}

test("pengelola memeriksa harga dan menolak Agen dengan alasan", async () => {
  await masuk(pengelola);
  const pengguna = userEvent.setup();
  render(<PengelolaPage />);
  await pengguna.click(await screen.findByRole("button", { name: /Grosir Mekar/ }));
  expect(await screen.findByText("Gula Pasir")).toBeVisible();
  await pengguna.click(screen.getByRole("button", { name: "Tolak" }));
  await pengguna.type(screen.getByLabelText("Alasan penolakan"), "Periksa kembali NIB");
  await pengguna.click(screen.getByRole("button", { name: "Kirim penolakan" }));
  expect(await screen.findByText("Periksa kembali NIB")).toBeVisible();
});

test("pemilik melihat total dengan ongkir dan penyesuaian jumlah minimum", async () => {
  await masuk(pemilik);
  const pengguna = userEvent.setup();
  render(<AgenWarungPage />);
  const katalog = await screen.findByRole("combobox", { name: "Barang katalog" });
  await pengguna.selectOptions(katalog, screen.getByRole("option", { name: /Gula Pasir/ }));
  await pengguna.click(screen.getByRole("button", { name: "Bandingkan" }));
  expect(await screen.findByText("Rp35.000")).toBeVisible();
  expect(screen.getByText(/Minimal pesanan 2 kg/)).toBeVisible();
  expect(screen.queryByText("Grosir Mekar")).not.toBeInTheDocument();
});

test("pengelola menambah barang lalu mengubah nama tanpa mengubah satuan", async () => {
  await masuk(pengelola);
  const pengguna = userEvent.setup();
  render(<PengelolaPage />);
  await pengguna.click(screen.getByRole("button", { name: "Katalog" }));
  await pengguna.click(await screen.findByRole("button", { name: "Tambah barang" }));
  await pengguna.type(screen.getByLabelText("Nama barang"), "Kacang Uji");
  await pengguna.type(screen.getByLabelText("Kategori"), "Sembako");
  await pengguna.type(screen.getByLabelText("Satuan"), "kg");
  await pengguna.click(screen.getByRole("button", { name: "Simpan barang" }));
  await pengguna.click(await screen.findByRole("button", { name: "Ubah Kacang Uji" }));
  expect(screen.queryByLabelText("Satuan")).not.toBeInTheDocument();
  await pengguna.type(screen.getByLabelText("Nama barang"), " Baru");
  await pengguna.click(screen.getByRole("button", { name: "Simpan barang" }));
  expect(await screen.findByText("Kacang Uji Baru")).toBeVisible();
});
