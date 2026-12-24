// Layout utama (H1). Pemilik: Haykal.
import GerakAplikasi from "@/components/tampilan/GerakAplikasi";
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Asisten Restok Warung",
  description: "Kasir warung dengan asisten restok AI",
};

export const viewport: Viewport = {
  themeColor: "#0b0b0c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="bg-latar text-tinta antialiased"><GerakAplikasi />{children}</body>
    </html>
  );
}
