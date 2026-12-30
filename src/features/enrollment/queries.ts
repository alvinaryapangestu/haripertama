import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export function getWibDateString(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(now);
}

export interface KantorTaskItem {
  id: string;
  urutan: number;
  judul: string;
  ringkasan: string;
  passed: boolean;
  bestScore: number | null;
}

export interface KantorLevelItem {
  id: string;
  urutan: number;
  nama: string;
  isFree: boolean;
  unlocked: boolean;
  lockReason: string | null;
  tasks: KantorTaskItem[];
}

export interface KantorDashboardData {
  needsOnboarding: boolean;
  profile: {
    nama: string;
    status: string;
    tujuan: string;
  } | null;
  track: {
    id: string;
    slug: string;
    divisi: string;
    companyName: string;
    personaAtasan: string;
  } | null;
  hasActivePass: boolean;
  chatUsed: number;
  chatLimit: number;
  levels: KantorLevelItem[];
}

export async function getKantorDashboardData(
  userId: string
): Promise<KantorDashboardData> {
  const admin = createSupabaseAdminClient();

  const { data: profile, error: profErr } = await admin
    .from("profiles")
    .select("nama, status, tujuan")
    .eq("id", userId)
    .maybeSingle();

  if (profErr) throw profErr;

  if (!profile || !profile.nama.trim()) {
    return {
      needsOnboarding: true,
      profile: null,
      track: null,
      hasActivePass: false,
      chatUsed: 0,
      chatLimit: 20,
      levels: [],
    };
  }

  const nowIso = new Date().toISOString();
  const todayWib = getWibDateString();

  const [{ data: activePass }, { data: quotaRow }, { data: trackRow }] =
    await Promise.all([
      admin
        .from("access_passes")
        .select("id")
        .eq("user_id", userId)
        .is("revoked_at", null)
        .gt("ends_at", nowIso)
        .limit(1)
        .maybeSingle(),
      admin
        .from("quota_counters")
        .select("chat_terpakai")
        .eq("user_id", userId)
        .eq("tanggal", todayWib)
        .maybeSingle(),
      admin
        .from("tracks")
        .select(
          `
          id,
          slug,
          divisi,
          persona_atasan,
          companies!inner ( nama ),
          levels (
            id,
            urutan,
            nama,
            is_free,
            tasks (
              id,
              urutan,
              judul,
              modul_json
            )
          )
        `
        )
        .eq("slug", "kasir-kopi-pagi")
        .eq("status", "published")
        .maybeSingle(),
    ]);

  const hasActivePass = Boolean(activePass);
  const chatLimit = hasActivePass ? 100 : 20;
  const chatUsed = quotaRow?.chat_terpakai ?? 0;

  if (!trackRow) {
    return {
      needsOnboarding: false,
      profile,
      track: null,
      hasActivePass,
      chatUsed,
      chatLimit,
      levels: [],
    };
  }

  // Pastikan enrollment aktif ada
  const { data: enrollment } = await admin
    .from("enrollments")
    .upsert(
      {
        user_id: userId,
        track_id: trackRow.id,
        status: "active",
      },
      { onConflict: "user_id,track_id" }
    )
    .select("id")
    .single();

  const { data: attempts } = enrollment
    ? await admin
        .from("attempts")
        .select("task_id, status, skor")
        .eq("enrollment_id", enrollment.id)
        .eq("status", "graded")
    : { data: [] };

  const bestScoreByTask = new Map<string, number>();
  for (const att of attempts ?? []) {
    if (typeof att.skor === "number") {
      const prev = bestScoreByTask.get(att.task_id) ?? -1;
      if (att.skor > prev) {
        bestScoreByTask.set(att.task_id, att.skor);
      }
    }
  }

  type RawTrack = {
    id: string;
    slug: string;
    divisi: string;
    persona_atasan: string;
    companies: { nama: string };
    levels: Array<{
      id: string;
      urutan: number;
      nama: string;
      is_free: boolean;
      tasks: Array<{
        id: string;
        urutan: number;
        judul: string;
        modul_json: { ringkasan?: string } | null;
      }>;
    }>;
  };

  const raw = trackRow as unknown as RawTrack;
  const sortedLevels = [...(raw.levels ?? [])].sort(
    (a, b) => a.urutan - b.urutan
  );

  let prevLevelAllPassed = true;
  const levels: KantorLevelItem[] = sortedLevels.map((lvl, idx) => {
    const sortedTasks = [...(lvl.tasks ?? [])].sort(
      (a, b) => a.urutan - b.urutan
    );

    const tasks: KantorTaskItem[] = sortedTasks.map((t) => {
      const best = bestScoreByTask.get(t.id) ?? null;
      return {
        id: t.id,
        urutan: t.urutan,
        judul: t.judul,
        ringkasan: t.modul_json?.ringkasan ?? "",
        bestScore: best,
        passed: best !== null && best >= 70,
      };
    });

    const isFirst = idx === 0;
    const prevOk = isFirst || prevLevelAllPassed;
    const passOk = lvl.is_free || hasActivePass;
    const unlocked = prevOk && passOk;

    let lockReason: string | null = null;
    if (!passOk && !prevOk) {
      lockReason = "Selesaikan level sebelumnya & aktifkan paket akses";
    } else if (!passOk) {
      lockReason = "Butuh Akses Penuh (Rp39.000 / 30 hari)";
    } else if (!prevOk) {
      lockReason = "Selesaikan semua tugas di level sebelumnya";
    }

    prevLevelAllPassed = tasks.length > 0 && tasks.every((t) => t.passed);

    return {
      id: lvl.id,
      urutan: lvl.urutan,
      nama: lvl.nama,
      isFree: lvl.is_free,
      unlocked,
      lockReason,
      tasks,
    };
  });

  return {
    needsOnboarding: false,
    profile,
    track: {
      id: raw.id,
      slug: raw.slug,
      divisi: raw.divisi,
      companyName: raw.companies.nama,
      personaAtasan: raw.persona_atasan,
    },
    hasActivePass,
    chatUsed,
    chatLimit,
    levels,
  };
}
