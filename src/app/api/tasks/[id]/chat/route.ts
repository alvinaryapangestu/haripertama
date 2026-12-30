import { NextResponse } from "next/server";
import { consumeChatQuota, refundChatQuota } from "@/lib/access/quota";
import { checkTaskAccess } from "@/lib/access/tasks";
import { generateSupervisorReply } from "@/lib/ai/adapter";
import { buildSupervisorChatPrompt } from "@/lib/ai/prompts";
import { chatRequestSchema } from "@/lib/ai/schemas";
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

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Pesan tidak valid." },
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

  const chatLimit = access.chatLimit ?? 20;
  const quota = await consumeChatQuota(user.id, chatLimit);
  if (!quota.allowed) {
    return NextResponse.json(
      {
        error: "Kuota chat AI hari ini sudah habis. Reset otomatis pukul 00.00 WIB.",
        chatUsed: quota.chatUsed,
        chatLimit,
      },
      { status: 429 }
    );
  }

  const admin = createSupabaseAdminClient();

  try {
    const { data: recentRows } = await admin
      .from("messages")
      .select("pengirim, isi")
      .eq("enrollment_id", access.enrollmentId)
      .eq("task_id", taskId)
      .order("created_at", { ascending: false })
      .limit(9);

    const history = [...(recentRows ?? [])].reverse().map((r) => ({
      role: (r.pengirim === "ai" ? "assistant" : "user") as "user" | "assistant",
      content: r.isi,
    }));
    history.push({ role: "user", content: parsed.data.message });

    const systemPrompt = buildSupervisorChatPrompt({
      namaAtasan: "Pak Budi",
      divisi: access.track.divisi,
      perusahaan: access.track.companyName,
      persona: access.track.personaAtasan,
      brief: access.task.briefMd,
    });

    const aiRes = await generateSupervisorReply({
      systemPrompt,
      history,
    });

    await Promise.all([
      admin.from("messages").insert([
        {
          enrollment_id: access.enrollmentId,
          task_id: taskId,
          pengirim: "user",
          isi: parsed.data.message,
        },
        {
          enrollment_id: access.enrollmentId,
          task_id: taskId,
          pengirim: "ai",
          isi: aiRes.text,
        },
      ]),
      admin.from("ai_usage").insert({
        user_id: user.id,
        jenis: "chat",
        model: aiRes.model,
        token_in: aiRes.tokenIn,
        token_out: aiRes.tokenOut,
      }),
    ]);

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(aiRes.text));
        controller.close();
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Chat-Used": String(quota.chatUsed),
        "X-Chat-Limit": String(chatLimit),
      },
    });
  } catch {
    await refundChatQuota(user.id);
    return NextResponse.json(
      {
        error:
          "Atasan AI sedang gangguan. Kuota chat kamu tidak berkurang, coba kirim lagi.",
      },
      { status: 502 }
    );
  }
}
