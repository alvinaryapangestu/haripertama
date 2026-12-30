import { NextResponse } from "next/server";
import { getWibDateString } from "@/features/enrollment/queries";
import { getRemainingDailySubmits } from "@/lib/access/quota";
import { checkTaskAccess } from "@/lib/access/tasks";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: taskId } = await context.params;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Harus login." }, { status: 401 });
  }

  const access = await checkTaskAccess(user.id, taskId);
  if (!access.allowed || !access.task || !access.enrollmentId) {
    return NextResponse.json(
      { error: access.reason ?? "Akses tugas ditolak." },
      { status: 403 }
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

  return NextResponse.json({
    task: access.task,
    level: access.level,
    track: access.track,
    messages: messages ?? [],
    attempts: attempts ?? [],
    chatUsed: quotaRow?.chat_terpakai ?? 0,
    chatLimit: access.chatLimit ?? 20,
    submitsRemaining: submitStats.remaining,
  });
}
