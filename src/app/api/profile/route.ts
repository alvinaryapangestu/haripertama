import { NextResponse } from "next/server";
import { profileSchema } from "@/features/enrollment/schemas";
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

  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();
  const { data: existingProfile } = await admin
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const { error: upsertErr } = await admin.from("profiles").upsert(
    {
      id: user.id,
      nama: parsed.data.nama,
      status: parsed.data.status,
      tujuan: parsed.data.tujuan,
      role: existingProfile?.role ?? "user",
    },
    { onConflict: "id" }
  );

  if (upsertErr) {
    return NextResponse.json(
      { error: "Gagal menyimpan profil pegawai." },
      { status: 500 }
    );
  }

  // Pastikan otomatis terdaftar di jalur aktif default (kasir-kopi-pagi) jika belum
  const { data: defaultTrack } = await admin
    .from("tracks")
    .select("id")
    .eq("slug", "kasir-kopi-pagi")
    .eq("status", "published")
    .maybeSingle();

  if (defaultTrack) {
    await admin.from("enrollments").upsert(
      {
        user_id: user.id,
        track_id: defaultTrack.id,
        status: "active",
      },
      { onConflict: "user_id,track_id", ignoreDuplicates: true }
    );
  }

  return NextResponse.json({ ok: true });
}
