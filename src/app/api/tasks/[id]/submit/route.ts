import { NextResponse } from "next/server";
import { getRemainingDailySubmits } from "@/lib/access/quota";
import { checkTaskAccess } from "@/lib/access/tasks";
import {
  gradeSubmissionWithRetry,
  type RubricCriterion,
} from "@/lib/ai/grader";
import { submitRequestSchema } from "@/lib/ai/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(
  request: Request,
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Format JSON tidak valid." }, { status: 400 });
  }

  const parsed = submitRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Jawaban tidak valid." },
      { status: 400 }
    );
  }

  const access = await checkTaskAccess(user.id, taskId);
  if (!access.allowed || !access.task || !access.track || !access.enrollmentId) {
    return NextResponse.json(
      { error: access.reason ?? "Akses tugas ditolak." },
      { status: 403 }
    );
  }

  const admin = createSupabaseAdminClient();
  const enrollmentId = access.enrollmentId;

  let attemptId = parsed.data.retryAttemptId ?? null;
  let answerToGrade = parsed.data.jawaban;

  if (attemptId) {
    const { data: existingFailed } = await admin
      .from("attempts")
      .select("id, jawaban, status")
      .eq("id", attemptId)
      .eq("enrollment_id", enrollmentId)
      .eq("task_id", taskId)
      .maybeSingle();

    if (!existingFailed) {
      return NextResponse.json(
        { error: "Percobaan tidak ditemukan." },
        { status: 404 }
      );
    }
    if (existingFailed.status === "graded") {
      return NextResponse.json({ attempt: existingFailed });
    }
    answerToGrade = existingFailed.jawaban;
  } else {
    // Cek idempotency key
    const { data: byKey } = await admin
      .from("attempts")
      .select("id, jawaban, status, skor, feedback_json, created_at")
      .eq("idempotency_key", parsed.data.idempotencyKey)
      .maybeSingle();

    if (byKey) {
      return NextResponse.json({ attempt: byKey });
    }

    // Cek batas 3 percobaan per hari (WIB)
    const submitStats = await getRemainingDailySubmits(enrollmentId, taskId);
    if (submitStats.remaining <= 0) {
      return NextResponse.json(
        {
          error:
            "Batas 3 percobaan untuk tugas ini hari ini sudah tercapai. Coba lagi besok pukul 00.00 WIB.",
        },
        { status: 429 }
      );
    }

    // Simpan jawaban dulu sebelum panggil AI
    const { data: created, error: insertErr } = await admin
      .from("attempts")
      .insert({
        enrollment_id: enrollmentId,
        task_id: taskId,
        jawaban: answerToGrade,
        status: "submitted",
        task_versi: access.task.versi,
        idempotency_key: parsed.data.idempotencyKey,
      })
      .select("id")
      .single();

    if (insertErr || !created) {
      return NextResponse.json(
        { error: "Gagal menyimpan jawaban." },
        { status: 500 }
      );
    }
    attemptId = created.id;
  }

  // Ambil rubrik hanya di server
  const { data: rubric } = await admin
    .from("task_rubrics")
    .select("kriteria_json, contoh_jawaban, nilai_lulus, kunci_json")
    .eq("task_id", taskId)
    .single();

  if (!rubric) {
    await admin
      .from("attempts")
      .update({ status: "failed" })
      .eq("id", attemptId);
    return NextResponse.json(
      { error: "Rubrik tugas belum tersedia." },
      { status: 500 }
    );
  }

  const gradeRes = await gradeSubmissionWithRetry({
    jawaban: answerToGrade,
    kriteriaJson: (rubric.kriteria_json ?? []) as RubricCriterion[],
    contohJawaban: rubric.contoh_jawaban ?? "",
    nilaiLulus: rubric.nilai_lulus ?? 70,
    kunciJson: (rubric.kunci_json ?? null) as Record<string, unknown> | null,
  });

  if (!gradeRes.ok) {
    await admin
      .from("attempts")
      .update({ status: "failed" })
      .eq("id", attemptId);

    return NextResponse.json(
      {
        error:
          "AI penilai sedang lambat/error. Jawabanmu tetap tersimpan—klik Nilai ulang tanpa memotong kuota.",
        attemptId,
        status: "failed",
      },
      { status: 502 }
    );
  }

  const { data: gradedAttempt } = await admin
    .from("attempts")
    .update({
      status: "graded",
      skor: gradeRes.totalScore,
      feedback_json: gradeRes.feedback,
    })
    .eq("id", attemptId)
    .select("id, jawaban, status, skor, feedback_json, created_at")
    .single();

  await admin.from("ai_usage").insert({
    user_id: user.id,
    jenis: "grade",
    model: gradeRes.model,
    token_in: gradeRes.tokenIn,
    token_out: gradeRes.tokenOut,
  });

  // Cek apakah semua tugas level Pemula sudah lulus
  const { data: pemulaLevel } = await admin
    .from("levels")
    .select("id, tasks(id)")
    .eq("track_id", access.track.id)
    .eq("urutan", 1)
    .maybeSingle();

  const pemulaIds = ((pemulaLevel?.tasks ?? []) as Array<{ id: string }>).map(
    (t) => t.id
  );
  let pemulaAllPassed = false;
  if (pemulaIds.length > 0) {
    const { data: passedRows } = await admin
      .from("attempts")
      .select("task_id")
      .eq("enrollment_id", enrollmentId)
      .eq("status", "graded")
      .gte("skor", 70)
      .in("task_id", pemulaIds);

    const passedSet = new Set((passedRows ?? []).map((r) => r.task_id));
    pemulaAllPassed = passedSet.size >= pemulaIds.length;
  }

  const submitStatsAfter = await getRemainingDailySubmits(enrollmentId, taskId);

  return NextResponse.json({
    attempt: gradedAttempt,
    passed: gradeRes.passed,
    pemulaAllPassed,
    submitsRemaining: submitStatsAfter.remaining,
  });
}
