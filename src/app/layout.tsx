import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Hari Pertama — Simulasi Dunia Kerja dengan AI",
  description:
    "Pilih industri dan divisi, lalu jalani kerja dari hari pertama sampai mahir bersama atasan AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${plusJakartaSans.variable} h-full antialiased`}>
      <body className="bg-dot-pattern min-h-screen flex flex-col bg-canvas text-ink font-sans">
        <Suspense
          fallback={
            <header className="sticky top-0 z-40 h-16 bg-white/90 border-b-2 border-lanyard" />
          }
        >
          <Navbar />
        </Suspense>
        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
