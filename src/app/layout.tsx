import type { Metadata } from "next";
import { Instrument_Serif, Inter } from "next/font/google";
import "./globals.css";
import { ClimoraProvider } from "@/components/ClimoraProvider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-serif-editorial",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "CLIMORA 2026 — Geospatial Climate Intelligence Kota Palembang",
  description:
    "Sistem Pendukung Keputusan berbasis Geospatial Intelligence dan Multi-Objective Optimization (NSGA-II) untuk mitigasi Urban Heat Island Kota Palembang.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${instrumentSerif.variable} h-full antialiased dark`}
    >
      <body className="h-full w-full bg-[#0B202A] text-[#F4F7F3] font-sans overflow-hidden">
        <ClimoraProvider>{children}</ClimoraProvider>
      </body>
    </html>
  );
}
