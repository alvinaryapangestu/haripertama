import { ArrowLeft, LogIn } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getTrackDetailBySlug } from "@/features/tracks/queries";
import { cn } from "@/lib/utils";

export default async function TrackDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const track = await getTrackDetailBySlug(slug);

  if (!track) {
    notFound();
  }

  const isPublished = track.status === "published";

  return (
    <section>
      <Link
        href="/jalur"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-ink/60 hover:text-brand mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Katalog</span>
      </Link>

      {/* Header Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-card border border-lanyard/35 mb-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-lanyard/20 rounded-full -mr-16 -mt-16" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-bold",
                  isPublished
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-ink/10 text-ink/60"
                )}
              >
                {isPublished ? "Tersedia" : "Segera hadir"}
              </span>
              <span className="px-3 py-1 rounded-full bg-canvas text-ink text-xs font-bold">
                {track.industryName} · {track.divisi}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">
              {track.divisi} di {track.companyName}
            </h1>
            <p className="text-sm text-ink/70 mt-2 max-w-2xl leading-relaxed">
              {track.companyProfile}{" "}
              {track.isFictional && (
                <span className="text-ink/50">(Perusahaan fiktif).</span>
              )}
            </p>
            {track.personaAtasan && (
              <p className="text-xs sm:text-sm text-ink/80 mt-2 max-w-2xl leading-relaxed">
                <strong className="text-brand">Atasan AI:</strong>{" "}
                {track.personaAtasan}
              </p>
            )}
          </div>

          <div className="shrink-0">
            {isPublished ? (
              <>
                <Link
                  href="/kantor"
                  className="w-full md:w-auto px-7 py-3.5 rounded-2xl bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-lg shadow-brand/20 flex items-center justify-center gap-2 transition-all"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Masuk hari pertama</span>
                </Link>
                <p className="text-[11px] text-center text-ink/50 mt-2 font-medium">
                  Level Pemula gratis selamanya
                </p>
              </>
            ) : (
              <button
                type="button"
                disabled
                className="w-full md:w-auto px-7 py-3.5 rounded-2xl bg-canvas text-ink/50 font-bold text-sm cursor-not-allowed"
              >
                Segera hadir
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Levels & Tasks */}
      <div className="space-y-4">
        {track.levels.map((lvl, idx) => (
          <div
            key={lvl.id}
            className="bg-white rounded-3xl p-5 sm:p-6 shadow-card border border-lanyard/35"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "w-9 h-9 rounded-xl font-extrabold flex items-center justify-center text-sm shrink-0",
                    lvl.isFree
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-lanyard/40 text-ink"
                  )}
                >
                  {idx + 1}
                </div>
                <div>
                  <h2 className="font-extrabold text-ink text-base">
                    {lvl.nama}
                  </h2>
                  <p className="text-xs text-ink/60">
                    {lvl.tasks.length} tugas praktik
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-bold",
                  lvl.isFree
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-ink/5 text-ink/70"
                )}
              >
                {lvl.isFree ? "Gratis" : "Berbayar · Rp39.000/30 hari"}
              </span>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              {lvl.tasks.map((t, tIdx) => (
                <div
                  key={t.id}
                  className="p-3.5 rounded-2xl bg-canvas/50 border border-ink/5"
                >
                  <div className="text-[11px] font-bold text-ink/50 uppercase mb-1">
                    Tugas {tIdx + 1}
                  </div>
                  <div className="font-bold text-ink text-sm leading-snug mb-1">
                    {t.judul}
                  </div>
                  {t.ringkasan && (
                    <p className="text-xs text-ink/60 line-clamp-2">
                      {t.ringkasan}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
