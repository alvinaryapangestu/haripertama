"use client";

import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface QuizData {
  pertanyaan: string;
  opsi: string[];
  jawaban_benar: number;
}

interface LearnModeProps {
  modulJson: Record<string, unknown>;
  onStartPractice: () => void;
}

export function LearnMode({ modulJson, onStartPractice }: LearnModeProps) {
  const ringkasan =
    typeof modulJson.ringkasan === "string" ? modulJson.ringkasan : "";
  const sop = Array.isArray(modulJson.sop)
    ? (modulJson.sop as string[])
    : [];
  const contoh = typeof modulJson.contoh === "string" ? modulJson.contoh : "";
  const tipsBudi =
    typeof modulJson.tips_budi === "string" ? modulJson.tips_budi : "";
  const kuis =
    modulJson.kuis && typeof modulJson.kuis === "object"
      ? (modulJson.kuis as QuizData)
      : null;

  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  return (
    <div className="space-y-5">
      {/* Ringkasan */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-card border border-lanyard/35 space-y-4">
        <div className="flex items-center gap-2 text-xs font-extrabold text-brand uppercase tracking-wider">
          <BookOpen className="w-4 h-4" />
          <span>Mode Belajar · Ringkasan &amp; SOP</span>
        </div>
        <p className="text-sm text-ink/85 leading-relaxed">{ringkasan}</p>

        {sop.length > 0 && (
          <div>
            <h2 className="text-xs font-extrabold text-ink uppercase tracking-wider mb-2.5">
              Langkah Standar (SOP)
            </h2>
            <ol className="space-y-2">
              {sop.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 p-3 rounded-2xl bg-canvas/60 text-sm text-ink/85"
                >
                  <span className="w-6 h-6 rounded-lg bg-brand text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {contoh && (
          <div className="p-4 rounded-2xl bg-canvas border border-ink/10">
            <div className="text-xs font-extrabold text-ink mb-1">
              Contoh Praktis
            </div>
            <p className="text-xs sm:text-sm text-ink/80 leading-relaxed">
              {contoh}
            </p>
          </div>
        )}

        {tipsBudi && (
          <div className="p-4 rounded-2xl bg-lanyard/20 border border-lanyard/40 flex items-start gap-3">
            <Lightbulb className="w-5 h-5 text-brand shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-extrabold text-ink">
                Tips Pak Budi
              </div>
              <p className="text-xs sm:text-sm text-ink/80 mt-0.5 leading-relaxed">
                {tipsBudi}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Kuis Cek Pemahaman */}
      {kuis && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-card border border-lanyard/35 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-ink">
              Kuis Cek Pemahaman
            </h2>
            <span className="text-[11px] font-semibold text-ink/55">
              Tidak memengaruhi skor tugas
            </span>
          </div>
          <p className="text-sm text-ink/85 font-medium">{kuis.pertanyaan}</p>

          <div className="space-y-2">
            {kuis.opsi.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrect = idx === kuis.jawaban_benar;
              const showResult = selectedOption !== null;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedOption(idx)}
                  className={cn(
                    "w-full text-left px-4 py-3 rounded-2xl border text-xs sm:text-sm font-semibold transition-all flex items-center justify-between gap-2",
                    !showResult &&
                      "bg-canvas/40 border-ink/10 hover:bg-canvas text-ink",
                    showResult &&
                      isCorrect &&
                      "bg-emerald-50 border-emerald-400 text-emerald-900",
                    showResult &&
                      isSelected &&
                      !isCorrect &&
                      "bg-red-50 border-red-300 text-red-800",
                    showResult &&
                      !isSelected &&
                      !isCorrect &&
                      "bg-canvas/20 border-ink/5 text-ink/50"
                  )}
                >
                  <span>{opt}</span>
                  {showResult && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                  {showResult && isSelected && !isCorrect && (
                    <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onStartPractice}
          className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all"
        >
          <span>Lanjut ke Mode Praktik</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
