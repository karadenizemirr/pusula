import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Inter ve Unbounded (SIL Open Font License) yerel değişken fontlar olarak paketlenir.
const inter = localFont({ src: "../fonts/Inter.woff2", variable: "--font-inter", weight: "100 900", display: "swap" });
const unbounded = localFont({ src: "../fonts/Unbounded.woff2", variable: "--font-unbounded", weight: "200 900", display: "swap" });

export const metadata: Metadata = { title: "Pusula Panel", description: "Pusula Kütüphane & Kafe yönetim paneli" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${inter.variable} ${unbounded.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
