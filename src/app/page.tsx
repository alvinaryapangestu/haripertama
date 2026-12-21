import { IdCard } from "lucide-react";

export default function HomePage() {
  return (
    <main className="flex-1 flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-3xl bg-white border border-lanyard/35 shadow-sm p-8 text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-brand flex items-center justify-center">
          <IdCard className="w-6 h-6 text-white" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">
          Hari Pertama
        </h1>
        <p className="text-sm text-ink/70">
          Simulasi dunia kerja dengan AI. Fondasi proyek siap.
        </p>
      </div>
    </main>
  );
}
