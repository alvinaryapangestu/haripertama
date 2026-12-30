import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { KantorDashboard } from "@/components/kantor/kantor-dashboard";
import KantorLoading from "@/app/kantor/loading";
import { getKantorDashboardData } from "@/features/enrollment/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function KantorContent() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/kantor");
  }

  const data = await getKantorDashboardData(user.id);
  if (data.needsOnboarding) {
    redirect("/onboarding");
  }

  return <KantorDashboard data={data} />;
}

export default function KantorPage() {
  return (
    <Suspense fallback={<KantorLoading />}>
      <KantorContent />
    </Suspense>
  );
}
