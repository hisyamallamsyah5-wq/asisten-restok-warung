// Layout utama (H1). Pemilik: Haykal.
// globals.css disalin dari hasil create-next-app (lihat README).
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Asisten Restok Warung",
  description: "Kasir warung dengan asisten restok AI",
};

export const viewport: Viewport = {
  themeColor: "#16a34a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
