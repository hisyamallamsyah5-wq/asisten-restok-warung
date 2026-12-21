// Manifest PWA (FE-01). Pemilik: Haykal. Ikon taruh di public/ikon-192.png dan public/ikon-512.png.
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Asisten Restok Warung",
    short_name: "Kasir Warung",
    start_url: "/kasir",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#16a34a",
    icons: [
      { src: "/ikon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/ikon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
