"use client";

import { ArrowLeft, BookOpen, Briefcase } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LearnMode } from "@/components/tasks/learn-mode";
import {
  PracticeMode,
  type TaskAttempt,
  type TaskMessage,
} from "@/components/tasks/practice-mode";
import { cn } from "@/lib/utils";

interface TaskWorkspaceProps {
  task: {
    id: string;
    urutan: number;
    judul: string;
    modulJson: Record<string, unknown>;
    briefMd: string;
    dataJson: Record<string, unknown>;
    tipeJawaban: string;
  };
  level: {
    nama: string;
  };
  track: {
    divisi: string;
    companyName: string;
  };
  initialMessages: TaskMessage[];
  initialAttempts: TaskAttempt[];
  initialChatUsed: number;
  chatLimit: number;
  initialSubmitsRemaining: number;
}

export function TaskWorkspace({
  task,
  level,
  track,
  initialMessages,
  initialAttempts,
  initialChatUsed,
  chatLimit,
  initialSubmitsRemaining,
}: TaskWorkspaceProps) {
  const [mode, setMode] = useState<"learn" | "practice">(
    initialAttempts.length > 0 || initialMessages.length > 0
      ? "practice"
      : "learn"
  );

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/kantor"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-ink/60 hover:text-brand mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Kantor</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold">
              Level {level.nama}
            </span>
            <span className="text-xs font-semibold text-ink/60">
              {track.divisi} · {track.companyName} · Tugas {task.urutan}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-ink">
            {task.judul}
          </h1>
        </div>

        {/* Mode Switcher: Belajar vs Praktik */}
        <div className="inline-flex bg-white p-1 rounded-2xl border border-ink/10 shadow-sm self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode("learn")}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all",
              mode === "learn"
                ? "bg-brand text-white shadow-sm"
                : "text-ink/70 hover:text-ink"
            )}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Mode Belajar</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("practice")}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all",
              mode === "practice"
                ? "bg-brand text-white shadow-sm"
                : "text-ink/70 hover:text-ink"
            )}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Mode Praktik</span>
          </button>
        </div>
      </div>

      {mode === "learn" ? (
        <LearnMode
          modulJson={task.modulJson}
          onStartPractice={() => setMode("practice")}
        />
      ) : (
        <PracticeMode
          taskId={task.id}
          briefMd={task.briefMd}
          dataJson={task.dataJson}
          tipeJawaban={task.tipeJawaban}
          initialMessages={initialMessages}
          initialAttempts={initialAttempts}
          initialChatUsed={initialChatUsed}
          chatLimit={chatLimit}
          initialSubmitsRemaining={initialSubmitsRemaining}
        />
      )}
    </section>
  );
}
