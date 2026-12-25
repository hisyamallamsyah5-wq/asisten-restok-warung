import { Archivo_Black, JetBrains_Mono } from "next/font/google";
import LandingWarung from "@/components/tampilan/LandingWarung";

const archivoBlack = Archivo_Black({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-archivo-black",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export default function Beranda() {
  return (
    <div className={`${archivoBlack.variable} ${jetbrainsMono.variable} landing-brutalist`}>
      <LandingWarung />
    </div>
  );
}
