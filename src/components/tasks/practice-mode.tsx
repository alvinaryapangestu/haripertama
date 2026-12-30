"use client";

import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardList,
  Loader2,
  MessageSquare,
  RefreshCw,
  Send,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CodeWorkbench } from "@/components/tasks/code-workbench";
import { MiniSheet } from "@/components/tasks/mini-sheet";
import { cn } from "@/lib/utils";

export interface TaskMessage {
  id: string;
  pengirim: "user" | "ai";
  isi: string;
  created_at: string;
}

export interface TaskAttemptFeedback {
  kriteria?: Array<{ id: string; skor: number; alasan: string }>;
  kekuatan?: string[];
  perbaikan?: string[];
  komentar_atasan?: string;
}

export interface TaskAttempt {
  id: string;
  jawaban: string;
  status: "submitted" | "graded" | "failed";
  skor: number | null;
  feedback_json: TaskAttemptFeedback | null;
  created_at: string;
}

interface PracticeModeProps {
  taskId: string;
  briefMd: string;
  dataJson: Record<string, unknown>;
  tipeJawaban: string;
  initialMessages: TaskMessage[];
  initialAttempts: TaskAttempt[];
  initialChatUsed: number;
  chatLimit: number;
  initialSubmitsRemaining: number;
}

export function PracticeMode({
  taskId,
  briefMd,
  dataJson,
  tipeJawaban,
  initialMessages,
  initialAttempts,
  initialChatUsed,
  chatLimit,
  initialSubmitsRemaining,
}: PracticeModeProps) {
  const [mobileTab, setMobileTab] = useState<"brief" | "chat" | "jawab">(
    "brief"
  );
  const [messages, setMessages] = useState<TaskMessage[]>(initialMessages);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [chatUsed, setChatUsed] = useState(initialChatUsed);

  const [attempts, setAttempts] = useState<TaskAttempt[]>(initialAttempts);
  const [answer, setAnswer] = useState(initialAttempts[0]?.jawaban ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitsRemaining, setSubmitsRemaining] = useState(
    initialSubmitsRemaining
  );
  const [pemulaAllPassed, setPemulaAllPassed] = useState(false);

  const chatRemaining = Math.max(0, chatLimit - chatUsed);
  const latestAttempt = attempts[0] ?? null;

  const workspaceType =
    typeof dataJson.workspace_type === "string"
      ? dataJson.workspace_type
      : tipeJawaban === "number_and_text"
        ? "sheet"
        : tipeJawaban === "sql" || tipeJawaban === "python"
          ? tipeJawaban
          : "text";

  function appendToAnswer(snippet: string) {
    setAnswer((prev) => {
      const next = prev.trim() ? `${prev.trim()}\n\n${snippet}` : snippet;
      return next.slice(0, 4000);
    });
    setMobileTab("jawab");
  }

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || chatLoading) return;

    setChatError(null);
    setChatLoading(true);
    setChatInput("");

    const tempUserId = `tmp-u-${Date.now()}`;
    const tempAiId = `tmp-a-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      {
        id: tempUserId,
        pengirim: "user",
        isi: trimmed,
        created_at: new Date().toISOString(),
      },
      {
        id: tempAiId,
        pengirim: "ai",
        isi: "...",
        created_at: new Date().toISOString(),
      },
    ]);

    try {
      const res = await fetch(`/api/tasks/${taskId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });

      if (!res.ok) {
        const errJson = (await res.json()) as {
          error?: string;
          chatUsed?: number;
        };
        if (typeof errJson.chatUsed === "number") {
          setChatUsed(errJson.chatUsed);
        }
        setMessages((prev) =>
          prev.filter((m) => m.id !== tempUserId && m.id !== tempAiId)
        );
        setChatInput(trimmed);
        setChatError(errJson.error ?? "Gagal menghubungi Pak Budi.");
        return;
      }

      const headerUsed = res.headers.get("X-Chat-Used");
      if (headerUsed) setChatUsed(Number(headerUsed));

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let fullText = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          fullText += decoder.decode(value, { stream: true });
          setMessages((prev) =>
            prev.map((m) => (m.id === tempAiId ? { ...m, isi: fullText } : m))
          );
        }
      } else {
        fullText = await res.text();
        setMessages((prev) =>
          prev.map((m) => (m.id === tempAiId ? { ...m, isi: fullText } : m))
        );
      }
    } catch {
      setMessages((prev) =>
        prev.filter((m) => m.id !== tempUserId && m.id !== tempAiId)
      );
      setChatInput(trimmed);
      setChatError("Gangguan koneksi. Kuota tidak berkurang, coba lagi.");
    } finally {
      setChatLoading(false);
    }
  }

  async function handleSubmitAnswer(retryAttemptId?: string) {
    if (submitting) return;
    if (!retryAttemptId && !answer.trim()) {
      setSubmitError("Tuliskan jawabanmu terlebih dahulu.");
      return;
    }

    setSubmitError(null);
    setSubmitting(true);

    const idempotencyKey =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `key-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    try {
      const res = await fetch(`/api/tasks/${taskId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jawaban: answer.trim() || "retry",
          idempotencyKey,
          ...(retryAttemptId ? { retryAttemptId } : {}),
        }),
      });

      const json = (await res.json()) as {
        error?: string;
        attemptId?: string;
        status?: "failed";
        attempt?: TaskAttempt;
        pemulaAllPassed?: boolean;
        submitsRemaining?: number;
      };

      if (!res.ok) {
        if (json.status === "failed" && json.attemptId) {
          setAttempts((prev) => [
            {
              id: json.attemptId!,
              jawaban: answer.trim(),
              status: "failed",
              skor: null,
              feedback_json: null,
              created_at: new Date().toISOString(),
            },
            ...prev.filter((a) => a.id !== json.attemptId),
          ]);
        }
        setSubmitError(json.error ?? "Gagal mengirim jawaban.");
        return;
      }

      if (json.attempt) {
        setAttempts((prev) => [
          json.attempt!,
          ...prev.filter((a) => a.id !== json.attempt!.id),
        ]);
      }
      if (typeof json.submitsRemaining === "number") {
        setSubmitsRemaining(json.submitsRemaining);
      }
      if (json.pemulaAllPassed) {
        setPemulaAllPassed(true);
      }
    } catch {
      setSubmitError("Gangguan koneksi saat mengirim jawaban.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Banner Rapor Pemula Lulus */}
      {pemulaAllPassed && (
        <div className="rounded-3xl bg-emerald-50 border-2 border-emerald-400 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Award className="w-7 h-7 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-extrabold text-emerald-950 text-base">
                Selamat! Semua Tugas Level Pemula Lulus
              </h3>
              <p className="text-xs sm:text-sm text-emerald-800 mt-0.5">
                Lanjutkan ke level Menengah &amp; Advanced untuk menghadapi
                komplain pelanggan, selisih kas, dan sertifikat simulasi.
              </p>
            </div>
          </div>
          <Link
            href="/harga"
            className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm whitespace-nowrap text-center"
          >
            Buka Akses Penuh
          </Link>
        </div>
      )}

      {/* Mobile Tabs */}
      <div
        role="tablist"
        aria-label="Tab praktik"
        className="grid grid-cols-3 gap-1 bg-white p-1.5 rounded-2xl border border-ink/10 md:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === "brief"}
          onClick={() => setMobileTab("brief")}
          className={cn(
            "py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5",
            mobileTab === "brief" ? "bg-brand text-white" : "text-ink/70"
          )}
        >
          <ClipboardList className="w-3.5 h-3.5" />
          <span>Brief</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === "chat"}
          onClick={() => setMobileTab("chat")}
          className={cn(
            "py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5",
            mobileTab === "chat" ? "bg-brand text-white" : "text-ink/70"
          )}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Pak Budi</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === "jawab"}
          onClick={() => setMobileTab("jawab")}
          className={cn(
            "py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5",
            mobileTab === "jawab" ? "bg-brand text-white" : "text-ink/70"
          )}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Jawab</span>
        </button>
      </div>

      <div className="grid md:grid-cols-12 gap-5 items-start">
        {/* Kolom Kiri: Brief + Workbench (Excel / SQL / Python) + Chat */}
        <div className="md:col-span-6 space-y-5">
          {/* Brief & Workbench */}
          <div
            className={cn(
              "bg-white rounded-3xl p-5 shadow-card border border-lanyard/35 space-y-4",
              mobileTab !== "brief" && "hidden md:block"
            )}
          >
            <div className="flex items-center gap-2 text-xs font-extrabold text-brand uppercase tracking-wider">
              <ClipboardList className="w-4 h-4" />
              <span>Brief Tugas</span>
            </div>
            <p className="text-sm text-ink/85 leading-relaxed whitespace-pre-line">
              {briefMd}
            </p>

            {workspaceType === "sheet" && (
              <MiniSheet dataJson={dataJson} onCopyToAnswer={appendToAnswer} />
            )}
            {(workspaceType === "sql" || workspaceType === "python") && (
              <CodeWorkbench
                language={workspaceType}
                dataJson={dataJson}
                onCopyToAnswer={appendToAnswer}
              />
            )}
          </div>

          {/* Chat Pak Budi */}
          <div
            className={cn(
              "bg-white rounded-3xl p-5 shadow-card border border-lanyard/35 flex flex-col",
              mobileTab !== "chat" && "hidden md:flex"
            )}
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-ink/10">
              <div>
                <h2 className="text-sm font-extrabold text-ink">
                  Chat Pak Budi (Atasan AI)
                </h2>
                <p className="text-[11px] text-ink/55">
                  Tanya petunjuk jika bingung—tidak memberi jawaban jadi.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-canvas text-[11px] font-bold text-ink">
                Sisa {chatRemaining}/{chatLimit}
              </span>
            </div>

            <div className="py-4 space-y-3 max-h-72 overflow-y-auto">
              {messages.length === 0 ? (
                <p className="text-xs text-ink/55 text-center py-6">
                  Belum ada percakapan. Tanya Pak Budi kalau ada langkah yang
                  belum jelas.
                </p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      "rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed max-w-[88%]",
                      m.pengirim === "user"
                        ? "ml-auto bg-brand text-white"
                        : "mr-auto bg-canvas text-ink"
                    )}
                  >
                    {m.isi}
                  </div>
                ))
              )}
            </div>

            {chatError && (
              <div className="mb-3 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-800">
                {chatError}
              </div>
            )}

            {chatRemaining <= 0 ? (
              <div className="rounded-xl bg-canvas p-3 text-xs font-semibold text-ink/70 text-center">
                Kuota chat AI hari ini habis. Reset otomatis pukul 00.00 WIB.
              </div>
            ) : (
              <form onSubmit={handleSendChat} className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Tanya Pak Budi..."
                  maxLength={1000}
                  disabled={chatLoading}
                  className="flex-1 rounded-xl border border-ink/15 bg-canvas/30 px-3 py-2 text-xs sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5"
                >
                  {chatLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Kolom Kanan: Jawaban & Feedback */}
        <div
          className={cn(
            "md:col-span-6 space-y-5",
            mobileTab !== "jawab" && "hidden md:block"
          )}
        >
          <div className="bg-white rounded-3xl p-5 shadow-card border border-lanyard/35 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-ink">
                Jawaban &amp; Laporanmu
              </h2>
              <span className="text-[11px] font-bold text-ink/60">
                Sisa kirim hari ini: {submitsRemaining}/3
              </span>
            </div>

            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              maxLength={4000}
              rows={8}
              placeholder="Tuliskan hasil perhitungan, langkah kerja, atau skrip komunikasimu..."
              className="w-full rounded-2xl border border-ink/15 bg-canvas/30 p-3.5 text-sm text-ink placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-brand/30"
            />

            <div className="flex items-center justify-between text-[11px] text-ink/55">
              <span>{answer.length} / 4.000 karakter</span>
              <span>Skor minimal lulus: 70</span>
            </div>

            {submitError && (
              <div
                role="alert"
                className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-semibold text-red-700"
              >
                {submitError}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={submitting || submitsRemaining <= 0}
                onClick={() => handleSubmitAnswer()}
                className="flex-1 py-3 px-5 rounded-2xl bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>{submitting ? "Menilai..." : "Kirim & Nilai"}</span>
              </button>

              {latestAttempt?.status === "failed" && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmitAnswer(latestAttempt.id)}
                  className="py-3 px-4 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-1.5"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Nilai ulang</span>
                </button>
              )}
            </div>
          </div>

          {/* Hasil Penilaian Terbaru */}
          {latestAttempt && latestAttempt.status === "graded" && (
            <div className="bg-white rounded-3xl p-5 shadow-card border border-lanyard/35 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {(latestAttempt.skor ?? 0) >= 70 ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-6 h-6 text-amber-600" />
                  )}
                  <div>
                    <div className="text-xs font-bold text-ink/60">
                      Hasil Penilaian
                    </div>
                    <div className="font-extrabold text-base text-ink">
                      {(latestAttempt.skor ?? 0) >= 70
                        ? "Lulus Tugas!"
                        : "Belum Lulus — Coba Perbaiki"}
                    </div>
                  </div>
                </div>
                <div
                  className={cn(
                    "px-4 py-2 rounded-2xl font-extrabold text-lg",
                    (latestAttempt.skor ?? 0) >= 70
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  )}
                >
                  {latestAttempt.skor ?? 0}
                </div>
              </div>

              {latestAttempt.feedback_json?.komentar_atasan && (
                <div className="p-3.5 rounded-2xl bg-canvas text-xs sm:text-sm text-ink/85">
                  <strong className="text-brand">Komentar Pak Budi:</strong>{" "}
                  {latestAttempt.feedback_json.komentar_atasan}
                </div>
              )}

              {latestAttempt.feedback_json?.kekuatan &&
                latestAttempt.feedback_json.kekuatan.length > 0 && (
                  <div>
                    <div className="text-xs font-extrabold text-emerald-700 mb-1">
                      Kekuatan
                    </div>
                    <ul className="list-disc pl-5 space-y-1 text-xs text-ink/80">
                      {latestAttempt.feedback_json.kekuatan.map((k, i) => (
                        <li key={i}>{k}</li>
                      ))}
                    </ul>
                  </div>
                )}

              {latestAttempt.feedback_json?.perbaikan &&
                latestAttempt.feedback_json.perbaikan.length > 0 && (
                  <div>
                    <div className="text-xs font-extrabold text-amber-700 mb-1">
                      Yang Perlu Diperbaiki
                    </div>
                    <ul className="list-disc pl-5 space-y-1 text-xs text-ink/80">
                      {latestAttempt.feedback_json.perbaikan.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
