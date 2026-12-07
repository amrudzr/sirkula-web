import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIRKULA — Smart Reverse Vending Machine Ecosystem",
  description: "Material Intelligence Berbasis AIoT untuk Pemulihan dan Keterlacakan Kemasan Minuman dalam Ekosistem Ekonomi Sirkular",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
