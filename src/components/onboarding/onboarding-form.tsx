"use client";

import { ArrowRight, IdCard, Loader2 } from "lucide-react";
import { useState } from "react";
import {
  STATUS_OPTIONS,
  TUJUAN_OPTIONS,
} from "@/features/enrollment/schemas";
import { cn } from "@/lib/utils";

interface OnboardingFormProps {
  initialNama?: string;
  initialStatus?: string;
  initialTujuan?: string;
}

export function OnboardingForm({
  initialNama = "",
  initialStatus = STATUS_OPTIONS[0],
  initialTujuan = TUJUAN_OPTIONS[0],
}: OnboardingFormProps) {
  const [nama, setNama] = useState(initialNama);
  const [status, setStatus] = useState(
    STATUS_OPTIONS.includes(initialStatus as (typeof STATUS_OPTIONS)[number])
      ? initialStatus
      : STATUS_OPTIONS[0]
  );
  const [tujuan, setTujuan] = useState(
    TUJUAN_OPTIONS.includes(initialTujuan as (typeof TUJUAN_OPTIONS)[number])
      ? initialTujuan
      : TUJUAN_OPTIONS[0]
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewInitial = nama.trim()
    ? nama.trim().charAt(0).toUpperCase()
    : "HP";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (nama.trim().length < 2) {
      setErrorMsg("Nama panggilan minimal 2 karakter.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama: nama.trim(), status, tujuan }),
      });
      const json = (await res.json()) as { error?: string };

      if (!res.ok) {
        setErrorMsg(json.error ?? "Gagal mencetak kartu pegawai.");
        return;
      }

      window.location.assign("/kantor");
    } catch {
      setErrorMsg("Terjadi gangguan koneksi. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid md:grid-cols-12 gap-8 items-center max-w-4xl mx-auto">
      {/* Form */}
      <div className="md:col-span-7 bg-white rounded-3xl p-6 sm:p-8 shadow-card border border-lanyard/35">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-lanyard/30 text-ink flex items-center justify-center shrink-0">
            <IdCard className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-ink">
              Cetak Kartu Pegawai
            </h1>
            <p className="text-xs text-ink/65">
              Isi data singkat sebelum masuk shift pertamamu di PT Kopi Pagi.
            </p>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-semibold text-red-700"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="onboarding-nama"
              className="block text-xs font-bold text-ink mb-1.5"
            >
              Nama Panggilan
            </label>
            <input
              id="onboarding-nama"
              type="text"
              required
              minLength={2}
              maxLength={40}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Dita"
              className="w-full rounded-xl border border-ink/15 bg-canvas/30 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-brand/30"
            />
          </div>

          <div>
            <span className="block text-xs font-bold text-ink mb-1.5">
              Status Saat Ini
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setStatus(opt)}
                  className={cn(
                    "px-3.5 py-2.5 rounded-xl text-xs font-bold text-left border transition-all",
                    status === opt
                      ? "bg-brand text-white border-brand shadow-sm"
                      : "bg-canvas/40 text-ink/80 border-ink/10 hover:bg-canvas"
                  )}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="onboarding-tujuan"
              className="block text-xs font-bold text-ink mb-1.5"
            >
              Tujuan Simulasi
            </label>
            <select
              id="onboarding-tujuan"
              value={tujuan}
              onChange={(e) => setTujuan(e.target.value)}
              className="w-full rounded-xl border border-ink/15 bg-canvas/30 px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
            >
              {TUJUAN_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-brand hover:bg-brand-dark disabled:opacity-60 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Cetak Kartu &amp; Masuk Kantor</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>

      {/* Live Preview ID Card */}
      <div className="md:col-span-5 flex flex-col items-center">
        <div className="w-8 h-12 bg-lanyard border-x-2 border-lanyard-dark/40 shadow-inner flex items-center justify-center">
          <span className="text-[7px] font-black text-ink/60 -rotate-90 tracking-widest uppercase whitespace-nowrap">
            KOPI PAGI
          </span>
        </div>
        <div className="w-10 h-5 bg-slate-300 border border-slate-400 rounded-md -mt-1 z-10 shadow-sm flex items-center justify-center">
          <div className="w-4 h-1.5 bg-slate-500 rounded-full" />
        </div>
        <div className="w-64 bg-white rounded-3xl shadow-badge border border-lanyard/35 overflow-hidden -mt-1.5">
          <div className="bg-brand h-20 p-4 flex flex-col justify-between">
            <div className="w-12 h-2.5 bg-canvas rounded-full mx-auto clip-slot -mt-1" />
            <div className="flex items-center justify-between text-white">
              <span className="font-extrabold text-xs tracking-tight">
                HARI PERTAMA
              </span>
              <span className="px-2 py-0.5 rounded-full bg-lanyard text-ink text-[10px] font-extrabold">
                PEGAWAI BARU
              </span>
            </div>
          </div>
          <div className="px-5 pb-5 pt-0 -mt-6">
            <div className="w-14 h-14 rounded-2xl bg-lanyard border-4 border-white shadow-md flex items-center justify-center text-ink font-extrabold text-xl mx-auto">
              {previewInitial}
            </div>
            <div className="text-center mt-2">
              <p className="font-extrabold text-ink text-base leading-tight">
                {nama.trim() || "Nama Kamu"}
              </p>
              <p className="text-xs font-bold text-brand mt-0.5">
                Kasir · PT Kopi Pagi
              </p>
              <p className="text-[11px] text-ink/60 mt-1">{status}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
