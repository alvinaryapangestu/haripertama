import { getWibDateString } from "@/features/enrollment/queries";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const FREE_CHAT_LIMIT = 20;
export const PAID_CHAT_LIMIT = 100;
export const DAILY_SUBMIT_LIMIT = 3;

export async function getUserChatLimit(userId: string): Promise<{
  hasActivePass: boolean;
  chatLimit: number;
}> {
  const admin = createSupabaseAdminClient();
  const nowIso = new Date().toISOString();

  const { data: activePass } = await admin
    .from("access_passes")
    .select("id")
    .eq("user_id", userId)
    .is("revoked_at", null)
    .gt("ends_at", nowIso)
    .limit(1)
    .maybeSingle();

  const hasActivePass = Boolean(activePass);
  return {
    hasActivePass,
    chatLimit: hasActivePass ? PAID_CHAT_LIMIT : FREE_CHAT_LIMIT,
  };
}

export async function consumeChatQuota(
  userId: string,
  limit: number
): Promise<{ allowed: boolean; chatUsed: number }> {
  const admin = createSupabaseAdminClient();
  const todayWib = getWibDateString();

  const { data, error } = await admin.rpc("consume_chat_quota", {
    p_user_id: userId,
    p_tanggal: todayWib,
    p_limit: limit,
  });

  if (error) throw error;

  const row = Array.isArray(data) ? data[0] : data;
  return {
    allowed: Boolean(row?.allowed),
    chatUsed: Number(row?.new_count ?? limit),
  };
}

export async function refundChatQuota(userId: string): Promise<void> {
  const admin = createSupabaseAdminClient();
  const todayWib = getWibDateString();

  await admin.rpc("refund_chat_quota", {
    p_user_id: userId,
    p_tanggal: todayWib,
  });
}

export async function getRemainingDailySubmits(
  enrollmentId: string,
  taskId: string
): Promise<{ usedToday: number; remaining: number }> {
  const admin = createSupabaseAdminClient();
  const todayWib = getWibDateString();
  const startOfDayWibIso = new Date(`${todayWib}T00:00:00+07:00`).toISOString();

  const { count, error } = await admin
    .from("attempts")
    .select("id", { count: "exact", head: true })
    .eq("enrollment_id", enrollmentId)
    .eq("task_id", taskId)
    .neq("status", "failed")
    .gte("created_at", startOfDayWibIso);

  if (error) throw error;

  const usedToday = count ?? 0;
  return {
    usedToday,
    remaining: Math.max(0, DAILY_SUBMIT_LIMIT - usedToday),
  };
}
