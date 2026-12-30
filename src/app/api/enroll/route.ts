import { NextResponse } from "next/server";
import { enrollSchema } from "@/features/enrollment/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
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

  const parsed = enrollSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();

  const { data: track } = await admin
    .from("tracks")
    .select("id, status")
    .eq("slug", parsed.data.trackSlug)
    .maybeSingle();

  if (!track || track.status !== "published") {
    return NextResponse.json(
      { error: "Jalur belum tersedia untuk diikuti." },
      { status: 404 }
    );
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("id, nama")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !profile.nama.trim()) {
    return NextResponse.json(
      { error: "Lengkapi kartu pegawai di onboarding terlebih dahulu." },
      { status: 400 }
    );
  }

  const { data: enrollment, error: enrollErr } = await admin
    .from("enrollments")
    .upsert(
      {
        user_id: user.id,
        track_id: track.id,
        status: "active",
      },
      { onConflict: "user_id,track_id" }
    )
    .select("id, status, started_at")
    .single();

  if (enrollErr) {
    return NextResponse.json(
      { error: "Gagal mendaftarkan ke jalur." },
      { status: 500 }
    );
  }

  return NextResponse.json({ enrollment });
}
