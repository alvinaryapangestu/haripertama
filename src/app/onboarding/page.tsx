import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { OnboardingForm } from "@/components/onboarding/onboarding-form";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function OnboardingContent() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/onboarding");
  }

  const admin = createSupabaseAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("nama, status, tujuan")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <OnboardingForm
      initialNama={profile?.nama ?? ""}
      initialStatus={profile?.status ?? ""}
      initialTujuan={profile?.tujuan ?? ""}
    />
  );
}

export default function OnboardingPage() {
  return (
    <section className="py-2 sm:py-6">
      <Suspense
        fallback={
          <div className="max-w-4xl mx-auto h-80 bg-white rounded-3xl shadow-card animate-pulse" />
        }
      >
        <OnboardingContent />
      </Suspense>
    </section>
  );
}
