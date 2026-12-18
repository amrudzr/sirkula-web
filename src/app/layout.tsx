import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { PwaProvider } from "@/components/pwa/PwaProvider";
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
  applicationName: "Sirkula",
  appleWebApp: {
    capable: true,
    title: "Sirkula",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/logo/logo%20sirkula%20-%201x1.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0472A2",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full font-sans antialiased selection:bg-[#72D98D]/30 selection:text-[#004DA1]">
        <PwaProvider>{children}</PwaProvider>
      </body>
    </html>
  );
}
