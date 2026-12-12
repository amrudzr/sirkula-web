import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  weight: ["400", "500", "600", "700", "800", "900"],
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title:
    "Sirkula: Material Intelligence Berbasis AIoT untuk Pemulihan dan Keterlacakan Kemasan Minuman dalam Ekosistem Ekonomi Sirkular",
  description:
    "Sirkula: Material Intelligence Berbasis AIoT untuk Pemulihan dan Keterlacakan Kemasan Minuman (PET & Aluminium) dalam Ekosistem Ekonomi Sirkular.",
  icons: {
    icon: "/logo/logo%20sirkula%20-%201x1.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full font-sans antialiased selection:bg-[#72D98D]/30 selection:text-[#004DA1]">
        {children}
      </body>
    </html>
  );
}
