"use client";

import { ArrowRight, ClipboardList, Layers } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { CatalogTrack } from "@/features/tracks/queries";
import { cn } from "@/lib/utils";

interface CatalogGridProps {
  industries: Array<{ id: string; slug: string; nama: string }>;
  tracks: CatalogTrack[];
}

export function CatalogGrid({ industries, tracks }: CatalogGridProps) {
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const filtered =
    activeFilter === "all"
      ? tracks
      : tracks.filter((t) => t.industrySlug === activeFilter);

  return (
    <div>
      {/* Filter Industri */}
      <div
        role="tablist"
        aria-label="Filter industri"
        className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 no-scrollbar"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === "all"}
          onClick={() => setActiveFilter("all")}
          className={cn(
            "px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all",
            activeFilter === "all"
              ? "bg-ink text-white shadow-sm"
              : "bg-white text-ink/70 hover:bg-white/80 border border-ink/10"
          )}
        >
          Semua
        </button>
        {industries.map((ind) => (
          <button
            key={ind.id}
            type="button"
            role="tab"
            aria-selected={activeFilter === ind.slug}
            onClick={() => setActiveFilter(ind.slug)}
            className={cn(
              "px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all",
              activeFilter === ind.slug
                ? "bg-ink text-white shadow-sm"
                : "bg-white text-ink/70 hover:bg-white/80 border border-ink/10"
            )}
          >
            {ind.nama}
          </button>
        ))}
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 text-center shadow-card border border-lanyard/35">
          <p className="text-sm font-semibold text-ink/70">
            Belum ada jalur di kategori ini. Coba pilih kategori lain.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((track) => {
            const isActive = track.status === "published";
            return (
              <div
                key={track.id}
                className={cn(
                  "bg-white rounded-3xl p-6 shadow-card border flex flex-col justify-between transition-all",
                  isActive
                    ? "border-brand/30 ring-2 ring-brand/10"
                    : "border-lanyard/35 opacity-85"
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="px-2.5 py-1 rounded-lg bg-canvas text-ink text-[11px] font-bold">
                      {track.industryName}
                    </span>
                    <span
                      className={cn(
                        "px-2.5 py-1 rounded-full text-[11px] font-bold",
                        isActive
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-ink/10 text-ink/60"
                      )}
                    >
                      {isActive ? "Tersedia" : "Segera hadir"}
                    </span>
                  </div>
                  <h2 className="text-lg font-extrabold text-ink leading-snug">
                    {track.divisi}
                  </h2>
                  <p className="text-xs font-semibold text-brand mt-0.5 mb-3">
                    {track.companyName}{" "}
                    {track.isFictional && (
                      <span className="text-ink/40 font-normal">(fiktif)</span>
                    )}
                  </p>
                  <p className="text-sm text-ink/70 leading-relaxed mb-4">
                    {track.companyProfile}
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-4 text-xs font-semibold text-ink/60 mb-4 pt-3 border-t border-ink/5">
                    <span className="flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5" /> {track.levelCount}{" "}
                      Level
                    </span>
                    <span className="flex items-center gap-1">
                      <ClipboardList className="w-3.5 h-3.5" />{" "}
                      {track.taskCount} Tugas
                    </span>
                  </div>
                  {isActive ? (
                    <Link
                      href={`/jalur/${track.slug}`}
                      className="w-full py-2.5 rounded-xl bg-brand hover:bg-brand-dark text-white font-bold text-sm transition-colors flex items-center justify-center gap-1.5"
                    >
                      <span>Lihat Detail Jalur</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="w-full py-2.5 rounded-xl bg-canvas text-ink/50 font-bold text-sm cursor-not-allowed"
                    >
                      Segera hadir
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
