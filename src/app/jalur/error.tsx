"use client";

import Link from "next/link";

export default function JalurError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="bg-white rounded-3xl p-8 text-center shadow-card border border-lanyard/35 max-w-md mx-auto space-y-4">
      <h2 className="text-lg font-extrabold text-ink">
        Gagal memuat katalog jalur
      </h2>
      <p className="text-sm text-ink/70">
        Terjadi kendala saat mengambil daftar jalur. Coba muat ulang halaman.
      </p>
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="px-5 py-2.5 rounded-xl bg-brand text-white text-sm font-bold"
        >
          Coba lagi
        </button>
        <Link
          href="/"
          className="px-5 py-2.5 rounded-xl bg-canvas text-ink text-sm font-bold"
        >
          Ke Beranda
        </Link>
      </div>
    </div>
  );
}
