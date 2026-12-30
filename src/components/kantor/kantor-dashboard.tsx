"use client";

import {
  ArrowRight,
  CheckCircle2,
  Lock,
  LogOut,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { KantorDashboardData } from "@/features/enrollment/queries";
import { cn } from "@/lib/utils";

interface KantorDashboardProps {
  data: KantorDashboardData;
}

export function KantorDashboard({ data }: KantorDashboardProps) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const profile = data.profile!;
  const track = data.track;
  const chatRemaining = Math.max(0, data.chatLimit - data.chatUsed);

  const totalTasks = data.levels.reduce((sum, l) => sum + l.tasks.length, 0);
  const passedTasks = data.levels.reduce(
    (sum, l) => sum + l.tasks.filter((t) => t.passed).length,
    0
  );

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <section className="space-y-6">
      {/* Top Row: ID Card + Greeting & Stats */}
      <div className="grid md:grid-cols-12 gap-6 items-start">
        {/* Kartu Pegawai */}
        <div className="md:col-span-4 bg-white rounded-3xl shadow-card border border-lanyard/35 overflow-hidden">
          <div className="bg-brand h-16 px-5 flex items-center justify-between text-white">
            <span className="font-extrabold text-xs tracking-wider uppercase">
              Kartu Pegawai
            </span>
            <span
              className={cn(
                "px-2.5 py-0.5 rounded-full text-[11px] font-extrabold",
                data.hasActivePass
                  ? "bg-lanyard text-ink"
                  : "bg-white/20 text-white"
              )}
            >
              {data.hasActivePass ? "AKSES PENUH" : "PEMULA GRATIS"}
            </span>
          </div>
          <div className="p-5">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-lanyard text-ink font-extrabold text-xl flex items-center justify-center shrink-0">
                {profile.nama.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h1 className="font-extrabold text-lg text-ink truncate">
                  {profile.nama}
                </h1>
                <p className="text-xs font-bold text-brand truncate">
                  {track ? `${track.divisi} · ${track.companyName}` : "Kasir"}
                </p>
                <p className="text-[11px] text-ink/60 truncate">
                  {profile.status}
                </p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-dashed border-ink/15 flex items-center justify-between gap-2">
              <Link
                href="/onboarding"
                className="text-xs font-bold text-brand hover:underline"
              >
                Ubah kartu
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-ink/60 hover:text-red-600 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Sapaan Pak Budi + Kuota & Progres */}
        <div className="md:col-span-8 space-y-4">
          <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-card border border-lanyard/35">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand/10 text-brand flex items-center justify-center shrink-0 font-extrabold text-sm">
                PB
              </div>
              <div>
                <div className="text-xs font-bold text-brand">
                  Pak Budi · Supervisor Outlet
                </div>
                <p className="text-sm text-ink/85 mt-1 leading-relaxed">
                  Selamat datang di shift pertamamu,{" "}
                  <strong>{profile.nama}</strong>! Mulai dari level{" "}
                  <strong>Pemula</strong> dulu ya. Baca modul singkatnya, lalu
                  praktikkan tugasnya—kalau bingung, langsung tanya saya di
                  ruang tugas.
                </p>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl p-4 shadow-card border border-ink/10 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-lanyard/25 text-ink flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-ink/55 uppercase">
                  Kuota Chat AI Hari Ini
                </div>
                <div className="text-lg font-extrabold text-ink">
                  {chatRemaining} / {data.chatLimit} pesan
                </div>
                <div className="text-[11px] text-ink/55">
                  Reset otomatis pukul 00.00 WIB
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-card border border-ink/10 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-ink/55 uppercase">
                  Progres Tugas Lulus
                </div>
                <div className="text-lg font-extrabold text-ink">
                  {passedTasks} / {totalTasks} tugas
                </div>
                <div className="text-[11px] text-ink/55">
                  Skor minimal lulus: 70
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Daftar Level & Tugas */}
      <div className="space-y-4">
        <h2 className="text-lg sm:text-xl font-extrabold text-ink">
          Daftar Tugas Shift
        </h2>

        {data.levels.map((lvl) => (
          <div
            key={lvl.id}
            className="bg-white rounded-3xl p-5 sm:p-6 shadow-card border border-lanyard/35"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "w-9 h-9 rounded-xl font-extrabold flex items-center justify-center text-sm shrink-0",
                    lvl.unlocked
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-ink/10 text-ink/50"
                  )}
                >
                  {lvl.unlocked ? lvl.urutan : <Lock className="w-4 h-4" />}
                </div>
                <div>
                  <h3 className="font-extrabold text-ink text-base">
                    Level {lvl.nama}
                  </h3>
                  {lvl.lockReason && (
                    <p className="text-xs text-ink/60">{lvl.lockReason}</p>
                  )}
                </div>
              </div>

              <span
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-bold",
                  lvl.isFree
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-lanyard/30 text-ink"
                )}
              >
                {lvl.isFree ? "Gratis" : "Berbayar"}
              </span>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              {lvl.tasks.map((task) => (
                <div
                  key={task.id}
                  className={cn(
                    "rounded-2xl p-4 border flex flex-col justify-between gap-3",
                    lvl.unlocked
                      ? "bg-canvas/50 border-ink/10"
                      : "bg-canvas/25 border-ink/5 opacity-70"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-bold text-ink/50 uppercase">
                        Tugas {task.urutan}
                      </span>
                      {task.passed && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {task.bestScore}
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-sm text-ink leading-snug">
                      {task.judul}
                    </h4>
                  </div>

                  {lvl.unlocked ? (
                    <Link
                      href={`/kantor/tugas/${task.id}`}
                      className="w-full py-2 px-3 rounded-xl bg-brand hover:bg-brand-dark text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>{task.passed ? "Lihat / Ulang" : "Kerjakan"}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <div className="w-full py-2 px-3 rounded-xl bg-ink/5 text-ink/45 font-bold text-xs flex items-center justify-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      <span>Terkunci</span>
                    </div>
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
