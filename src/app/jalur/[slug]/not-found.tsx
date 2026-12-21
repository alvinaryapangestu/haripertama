import Link from "next/link";

export default function TrackNotFound() {
  return (
    <div className="bg-white rounded-3xl p-8 text-center shadow-card border border-lanyard/35 max-w-md mx-auto space-y-4">
      <h1 className="text-xl font-extrabold text-ink">Jalur tidak ditemukan</h1>
      <p className="text-sm text-ink/70">
        Jalur simulasi yang kamu cari belum tersedia atau sudah dipindahkan.
      </p>
      <Link
        href="/jalur"
        className="inline-block px-5 py-2.5 rounded-xl bg-brand text-white text-sm font-bold"
      >
        Lihat Katalog Jalur
      </Link>
    </div>
  );
}
