import { getUserChatLimit } from "@/lib/access/quota";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export interface TaskAccessResult {
  allowed: boolean;
  reason?: string;
  enrollmentId?: string;
  hasActivePass?: boolean;
  chatLimit?: number;
  task?: {
    id: string;
    levelId: string;
    urutan: number;
    judul: string;
    modulJson: Record<string, unknown>;
    briefMd: string;
    dataJson: Record<string, unknown>;
    tipeJawaban: string;
    versi: number;
  };
  level?: {
    id: string;
    urutan: number;
    nama: string;
    isFree: boolean;
  };
  track?: {
    id: string;
    slug: string;
    divisi: string;
    personaAtasan: string;
    companyName: string;
  };
}

export async function checkTaskAccess(
  userId: string,
  taskId: string
): Promise<TaskAccessResult> {
  const admin = createSupabaseAdminClient();

  const { data: taskRow, error: taskErr } = await admin
    .from("tasks")
    .select(
      `
      id,
      level_id,
      urutan,
      judul,
      modul_json,
      brief_md,
      data_json,
      tipe_jawaban,
      versi,
      levels!inner (
        id,
        track_id,
        urutan,
        nama,
        is_free,
        tracks!inner (
          id,
          slug,
          divisi,
          persona_atasan,
          status,
          companies!inner ( nama )
        )
      )
    `
    )
    .eq("id", taskId)
    .maybeSingle();

  if (taskErr) throw taskErr;
  if (!taskRow) {
    return { allowed: false, reason: "Tugas tidak ditemukan." };
  }

  type RawTask = {
    id: string;
    level_id: string;
    urutan: number;
    judul: string;
    modul_json: Record<string, unknown>;
    brief_md: string;
    data_json: Record<string, unknown>;
    tipe_jawaban: string;
    versi: number;
    levels: {
      id: string;
      track_id: string;
      urutan: number;
      nama: string;
      is_free: boolean;
      tracks: {
        id: string;
        slug: string;
        divisi: string;
        persona_atasan: string;
        status: string;
        companies: { nama: string };
      };
    };
  };

  const raw = taskRow as unknown as RawTask;
  const level = raw.levels;
  const track = level.tracks;

  if (track.status !== "published") {
    return { allowed: false, reason: "Jalur belum dipublikasikan." };
  }

  const { hasActivePass, chatLimit } = await getUserChatLimit(userId);

  if (!level.is_free && !hasActivePass) {
    return {
      allowed: false,
      reason: "Level ini memerlukan paket Akses Penuh yang aktif.",
    };
  }

  // Pastikan enrollment ada
  const { data: enrollment } = await admin
    .from("enrollments")
    .upsert(
      {
        user_id: userId,
        track_id: track.id,
        status: "active",
      },
      { onConflict: "user_id,track_id" }
    )
    .select("id")
    .single();

  if (!enrollment) {
    return { allowed: false, reason: "Gagal memuat kepesertaan jalur." };
  }

  // Cek aturan unlock: jika level.urutan > 1, semua tugas di level.urutan - 1 harus lulus (skor >= 70)
  if (level.urutan > 1) {
    const { data: prevLevel } = await admin
      .from("levels")
      .select("id, tasks(id)")
      .eq("track_id", track.id)
      .eq("urutan", level.urutan - 1)
      .maybeSingle();

    const prevTaskIds = (
      (prevLevel?.tasks ?? []) as Array<{ id: string }>
    ).map((t) => t.id);

    if (prevTaskIds.length > 0) {
      const { data: passedAttempts } = await admin
        .from("attempts")
        .select("task_id, skor")
        .eq("enrollment_id", enrollment.id)
        .eq("status", "graded")
        .gte("skor", 70)
        .in("task_id", prevTaskIds);

      const passedSet = new Set(
        (passedAttempts ?? []).map((a) => a.task_id)
      );
      if (passedSet.size < prevTaskIds.length) {
        return {
          allowed: false,
          reason: "Selesaikan semua tugas di level sebelumnya terlebih dahulu.",
        };
      }
    }
  }

  return {
    allowed: true,
    enrollmentId: enrollment.id,
    hasActivePass,
    chatLimit,
    task: {
      id: raw.id,
      levelId: raw.level_id,
      urutan: raw.urutan,
      judul: raw.judul,
      modulJson: raw.modul_json ?? {},
      briefMd: raw.brief_md,
      dataJson: raw.data_json ?? {},
      tipeJawaban: raw.tipe_jawaban,
      versi: raw.versi,
    },
    level: {
      id: level.id,
      urutan: level.urutan,
      nama: level.nama,
      isFree: level.is_free,
    },
    track: {
      id: track.id,
      slug: track.slug,
      divisi: track.divisi,
      personaAtasan: track.persona_atasan,
      companyName: track.companies.nama,
    },
  };
}
