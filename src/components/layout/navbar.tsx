"use client";

import { Briefcase, IdCard } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Beranda", mobileLabel: "Beranda", match: (p: string) => p === "/" },
  {
    href: "/jalur",
    label: "Katalog Jalur",
    mobileLabel: "Katalog",
    match: (p: string) => p.startsWith("/jalur"),
  },
  {
    href: "/harga",
    label: "Harga",
    mobileLabel: "Harga",
    match: (p: string) => p.startsWith("/harga"),
  },
  {
    href: "/sertifikat",
    label: "Sertifikat",
    mobileLabel: "Sertifikat",
    match: (p: string) => p.startsWith("/sertifikat"),
  },
];

export function Navbar() {
  const pathname = usePathname() ?? "/";

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b-2 border-lanyard shadow-[0_6px_24px_-18px_#3B2416]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="relative w-9 h-9 rounded-xl bg-brand flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
            <div className="w-3.5 h-1 bg-lanyard rounded-full -top-1.5 absolute" />
            <IdCard className="w-5 h-5 text-white" />
          </div>
          <div className="text-left leading-tight">
            <span className="font-extrabold text-ink text-base tracking-tight block">
              Hari Pertama
            </span>
            <span className="text-[11px] font-semibold text-brand uppercase tracking-wider block -mt-0.5">
              Simulasi Kerja AI
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-1 bg-canvas/70 p-1 rounded-full"
        >
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "px-4 py-1.5 rounded-full text-sm font-semibold transition-all",
                  active
                    ? "bg-white text-brand shadow-sm"
                    : "text-ink/70 hover:text-ink"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/kantor"
            className="flex items-center gap-2 bg-ink hover:bg-brand text-white text-xs sm:text-sm font-semibold px-3.5 sm:px-4 py-2 rounded-full transition-colors shadow-sm"
          >
            <Briefcase className="w-4 h-4 text-lanyard" />
            <span>Masuk Kantor</span>
          </Link>
        </div>
      </div>

      {/* Mobile Sub-nav */}
      <nav
        aria-label="Navigasi mobile"
        className="md:hidden border-t border-ink/5 px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar"
      >
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "whitespace-nowrap px-3.5 py-1 rounded-full text-xs font-semibold transition-all",
                active
                  ? "bg-white text-brand shadow-sm"
                  : "text-ink/70 hover:text-ink"
              )}
            >
              {item.mobileLabel}
            </Link>
          );
        })}
        <Link
          href="/kantor"
          className={cn(
            "whitespace-nowrap px-3.5 py-1 rounded-full text-xs font-semibold transition-all",
            pathname.startsWith("/kantor")
              ? "bg-white text-brand shadow-sm"
              : "text-ink/70 hover:text-ink"
          )}
        >
          Kantor
        </Link>
      </nav>
    </header>
  );
}
