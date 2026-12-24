import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import LayoutAdmin from "@/app/admin/layout";

vi.mock("next/navigation", () => ({ usePathname: () => "/admin/agen" }));

const server = setupServer(http.get("*/api/auth/saya", () => HttpResponse.json({
  email: "pemilik@warung.example", peran: "pemilik", warung_id: "warung-uji",
  nama_warung: "Warung Melati", penyalur_id: null, nama_penyalur: null, demo: true,
})));

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

test("navigasi menampilkan nama warung dari sesi dan tautan penyalur berlabel Agen", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "");
  render(<LayoutAdmin><p>Isi admin</p></LayoutAdmin>);
  expect(await screen.findByText("Warung Melati")).toBeVisible();
  const tautan = screen.getByRole("link", { name: "Agen" });
  expect(tautan).toHaveAttribute("href", "/admin/agen");
  expect(tautan).toHaveAttribute("aria-current", "page");
});

test("emblem dapat diputar dan dikembalikan dari keyboard", async () => {
  vi.stubEnv("NEXT_PUBLIC_PAKAI_MOCK", "");
  const pengguna = userEvent.setup();
  render(<LayoutAdmin><p>Isi admin</p></LayoutAdmin>);
  const tombol = screen.getByRole("button", { name: "Putar emblem warung" });
  tombol.focus();
  await pengguna.keyboard("{Enter}");
  expect(tombol).toHaveAttribute("aria-pressed", "true");
  await pengguna.keyboard(" ");
  expect(tombol).toHaveAttribute("aria-pressed", "false");
});
