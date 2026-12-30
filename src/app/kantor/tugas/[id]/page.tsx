import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import type { TaskAttempt, TaskMessage } from "@/components/tasks/practice-mode";
import { TaskWorkspace } from "@/components/tasks/task-workspace";
import { getWibDateString } from "@/features/enrollment/queries";
import { getRemainingDailySubmits } from "@/lib/access/quota";
import { checkTaskAccess } from "@/lib/access/tasks";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function TaskPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id: taskId } = await params;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/kantor/tugas/${taskId}`);
  }

  const access = await checkTaskAccess(user.id, taskId);
  if (
    !access.allowed ||
    !access.task ||
    !access.level ||
    !access.track ||
    !access.enrollmentId
  ) {
    return (
      <div className="bg-white rounded-3xl p-8 text-center shadow-card border border-lanyard/35 max-w-md mx-auto space-y-4">
        <h1 className="text-xl font-extrabold text-ink">Tugas Terkunci</h1>
        <p className="text-sm text-ink/70">
          {access.reason ?? "Kamu belum memiliki akses ke tugas ini."}
        </p>
        <Link
          href="/kantor"
          className="inline-block px-5 py-2.5 rounded-xl bg-brand text-white text-sm font-bold"
        >
          Kembali ke Kantor
        </Link>
      </div>
    );
  }

  const admin = createSupabaseAdminClient();
  const todayWib = getWibDateString();

  const [
    { data: messages },
    { data: attempts },
    { data: quotaRow },
    submitStats,
  ] = await Promise.all([
    admin
      .from("messages")
      .select("id, pengirim, isi, created_at")
      .eq("enrollment_id", access.enrollmentId)
      .eq("task_id", taskId)
      .order("created_at", { ascending: true }),
    admin
      .from("attempts")
      .select("id, jawaban, status, skor, feedback_json, created_at")
      .eq("enrollment_id", access.enrollmentId)
      .eq("task_id", taskId)
      .order("created_at", { ascending: false })
      .limit(10),
    admin
      .from("quota_counters")
      .select("chat_terpakai")
      .eq("user_id", user.id)
      .eq("tanggal", todayWib)
      .maybeSingle(),
    getRemainingDailySubmits(access.enrollmentId, taskId),
  ]);

  return (
    <TaskWorkspace
      task={access.task}
      level={access.level}
      track={access.track}
      initialMessages={(messages ?? []) as TaskMessage[]}
      initialAttempts={(attempts ?? []) as TaskAttempt[]}
      initialChatUsed={quotaRow?.chat_terpakai ?? 0}
      chatLimit={access.chatLimit ?? 20}
      initialSubmitsRemaining={submitStats.remaining}
    />
  );
}

export default function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-10 w-64 bg-white rounded-xl" />
          <div className="h-72 bg-white rounded-3xl shadow-card" />
        </div>
      }
    >
      <TaskPageContent params={params} />
    </Suspense>
  );
}
