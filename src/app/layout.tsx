import type { Metadata } from "next";
import "./globals.css";
import "leaflet/dist/leaflet.css";
import AmbientBackground from "@/components/layout/AmbientBackground";
import BottomNav from "@/components/layout/BottomNav";
import PersistHydration from "@/components/layout/PersistHydration";

export const metadata: Metadata = {
  title: "KlikKost — Direktori Kost Sekitar UNNES",
  description:
    "Direktori kost hyper-local di sekitar Universitas Negeri Semarang (UNNES). Bandingkan Listing Reguler dari pemilik dan kost KlikKost Verified dengan laporan inspeksi 4 pilar.",
  icons: {
    icon: [
      { url: "/logoklikkost.png", type: "image/png" },
    ],
    shortcut: "/logoklikkost.png",
    apple: "/logoklikkost.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-dvh bg-slate-50 text-slate-600 antialiased">
        <AmbientBackground />
        <PersistHydration />
        {children}
        <BottomNav />
      </body>
    </html>
  );
}
