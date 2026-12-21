import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t-2 border-lanyard bg-white/75 mt-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink/60">
        <div className="flex items-center gap-2 text-center sm:text-left">
          <span className="w-2 h-2 rounded-full bg-lanyard shrink-0" />
          <span>
            <strong className="text-ink">Hari Pertama</strong> — Simulasi dunia
            kerja dengan AI.
          </span>
        </div>
        <div className="flex items-center gap-4 font-medium">
          <Link href="/privasi" className="hover:text-brand transition-colors">
            Privasi
          </Link>
          <Link href="/syarat" className="hover:text-brand transition-colors">
            Syarat
          </Link>
        </div>
      </div>
    </footer>
  );
}
