import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function getSafeNextPath(rawNext?: string): string {
  if (!rawNext) return "/kantor";
  if (rawNext.startsWith("/") && !rawNext.startsWith("//")) {
    return rawNext;
  }
  return "/kantor";
}

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const nextPath = getSafeNextPath(params.next);

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect(nextPath);
  }

  return <LoginForm nextPath={nextPath} initialError={params.error} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return (
    <section className="py-4 sm:py-8">
      <Suspense
        fallback={
          <div className="max-w-md mx-auto h-96 bg-white rounded-3xl shadow-card animate-pulse" />
        }
      >
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
