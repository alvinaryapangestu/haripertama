import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

const EXPECTED_TABLES = [
  "profiles",
  "industries",
  "companies",
  "tracks",
  "levels",
  "tasks",
  "task_rubrics",
  "enrollments",
  "attempts",
  "messages",
  "plans",
  "orders",
  "payment_events",
  "access_passes",
  "ai_usage",
  "quota_counters",
  "certificates",
];

describe("RLS migration static checks", () => {
  const rlsSql = fs.readFileSync(
    path.resolve(__dirname, "../supabase/migrations/0002_rls_policies.sql"),
    "utf8"
  );

  it("enables RLS on every table in the schema", () => {
    for (const table of EXPECTED_TABLES) {
      expect(rlsSql).toContain(
        `ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`
      );
    }
  });

  it("never exposes task_rubrics or payment_events to anon or authenticated", () => {
    expect(rlsSql).not.toMatch(/ON\s+public\.task_rubrics\b/i);
    expect(rlsSql).not.toMatch(/ON\s+public\.payment_events\b/i);
  });

  it("restricts direct client reads on tasks to free levels only", () => {
    expect(rlsSql).toMatch(/ON\s+public\.tasks\s+FOR\s+SELECT/i);
    expect(rlsSql).toContain("l.is_free = true");
  });
});

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const hasLiveSupabase = Boolean(supabaseUrl && anonKey && serviceRoleKey);

describe.skipIf(!hasLiveSupabase)("Live Supabase RLS isolation", () => {
  it("prevents User B from reading User A data and blocks task_rubrics/payment_events", async () => {
    const admin = createClient(supabaseUrl!, serviceRoleKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const suffix = Date.now();
    const emailA = `rls-a-${suffix}@example.com`;
    const emailB = `rls-b-${suffix}@example.com`;
    const password = "TestPassword!123";

    const { data: userAData, error: errA } = await admin.auth.admin.createUser({
      email: emailA,
      password,
      email_confirm: true,
    });
    expect(errA).toBeNull();
    const userAId = userAData.user!.id;

    const { data: userBData, error: errB } = await admin.auth.admin.createUser({
      email: emailB,
      password,
      email_confirm: true,
    });
    expect(errB).toBeNull();
    const userBId = userBData.user!.id;

    try {
      const { error: profileErr } = await admin.from("profiles").insert([
        { id: userAId, nama: "User A", status: "Mahasiswa", tujuan: "Latihan" },
        { id: userBId, nama: "User B", status: "Fresh Grad", tujuan: "Kerja" },
      ]);
      expect(profileErr).toBeNull();

      const trackId = "33333333-3333-3333-3333-333333333301";
      const { data: enrollmentA, error: enrollErr } = await admin
        .from("enrollments")
        .insert({ user_id: userAId, track_id: trackId })
        .select("id")
        .single();

      expect(enrollErr).toBeNull();
      expect(enrollmentA?.id).toBeTruthy();

      const clientB = createClient(supabaseUrl!, anonKey!);
      const { error: signInErr } = await clientB.auth.signInWithPassword({
        email: emailB,
        password,
      });
      expect(signInErr).toBeNull();

      // User B cannot read User A's profile or enrollment
      const { data: profileAFromB } = await clientB
        .from("profiles")
        .select("*")
        .eq("id", userAId);
      expect(profileAFromB ?? []).toHaveLength(0);

      const { data: enrollmentAFromB } = await clientB
        .from("enrollments")
        .select("*")
        .eq("user_id", userAId);
      expect(enrollmentAFromB ?? []).toHaveLength(0);

      // User B cannot read task_rubrics, payment_events, or paid tasks
      const { data: rubrics } = await clientB.from("task_rubrics").select("*");
      expect(rubrics ?? []).toHaveLength(0);

      const { data: paymentEvents } = await clientB
        .from("payment_events")
        .select("*");
      expect(paymentEvents ?? []).toHaveLength(0);

      const { data: paidTasks } = await clientB
        .from("tasks")
        .select("id")
        .eq("level_id", "44444444-4444-4444-4444-444444444402");
      expect(paidTasks ?? []).toHaveLength(0);
    } finally {
      await admin.auth.admin.deleteUser(userAId);
      await admin.auth.admin.deleteUser(userBId);
    }
  }, 15000);
});
