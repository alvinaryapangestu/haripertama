"use client";

import { IdCard, Loader2, LogIn, Mail, UserPlus } from "lucide-react";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface LoginFormProps {
  nextPath: string;
  initialError?: string;
}

export function LoginForm({ nextPath, initialError }: LoginFormProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    initialError === "auth_callback_failed"
      ? "Gagal memverifikasi sesi login. Silakan coba lagi."
      : null
  );
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || password.length < 6) {
      setErrorMsg("Masukkan email valid dan kata sandi minimal 6 karakter.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMsg("Email atau kata sandi salah. Coba periksa kembali.");
          return;
        }
        window.location.assign(nextPath);
        return;
      } else {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: redirectTo },
        });
        if (error) {
          setErrorMsg(error.message || "Gagal mendaftar. Coba lagi.");
          return;
        }
        if (data.session) {
          window.location.assign(nextPath);
          return;
        } else {
          setInfoMsg(
            "Akun berhasil dibuat! Silakan cek kotak masuk email kamu untuk konfirmasi, lalu masuk kembali."
          );
          setMode("login");
        }
      }
    } catch {
      setErrorMsg("Terjadi gangguan koneksi. Coba beberapa saat lagi.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleAuth() {
    setErrorMsg(null);
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) {
        setErrorMsg("Login Google belum tersedia atau gagal dihubungkan.");
        setLoading(false);
      }
    } catch {
      setErrorMsg("Gagal memulai login Google.");
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto bg-white rounded-3xl p-6 sm:p-8 shadow-card border border-lanyard/35">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-2xl bg-brand text-white flex items-center justify-center mx-auto mb-3 shadow-sm">
          <IdCard className="w-6 h-6" />
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-ink">
          {mode === "login" ? "Masuk ke Kantor" : "Daftar Akun Baru"}
        </h1>
        <p className="text-xs sm:text-sm text-ink/70 mt-1">
          {mode === "login"
            ? "Lanjutkan simulasi kerjamu di PT Kopi Pagi."
            : "Gratis untuk seluruh level Pemula, tanpa kartu kredit."}
        </p>
      </div>

      {/* Mode Switch */}
      <div className="grid grid-cols-2 gap-1 bg-canvas p-1 rounded-2xl mb-5">
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setErrorMsg(null);
          }}
          className={cn(
            "py-2 rounded-xl text-xs font-bold transition-all",
            mode === "login"
              ? "bg-white text-brand shadow-sm"
              : "text-ink/60 hover:text-ink"
          )}
        >
          Masuk
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("register");
            setErrorMsg(null);
          }}
          className={cn(
            "py-2 rounded-xl text-xs font-bold transition-all",
            mode === "register"
              ? "bg-white text-brand shadow-sm"
              : "text-ink/60 hover:text-ink"
          )}
        >
          Daftar Baru
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mb-4 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-semibold text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {infoMsg && (
        <div className="mb-4 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800">
          {infoMsg}
        </div>
      )}

      <form onSubmit={handleEmailAuth} className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="block text-xs font-bold text-ink mb-1.5"
          >
            Email
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className="w-full rounded-xl border border-ink/15 bg-canvas/30 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-brand/30"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-xs font-bold text-ink mb-1.5"
          >
            Kata Sandi
          </label>
          <input
            id="login-password"
            type="password"
            required
            minLength={6}
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 6 karakter"
            className="w-full rounded-xl border border-ink/15 bg-canvas/30 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-brand/30"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-2xl bg-brand hover:bg-brand-dark disabled:opacity-60 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : mode === "login" ? (
            <LogIn className="w-4 h-4" />
          ) : (
            <UserPlus className="w-4 h-4" />
          )}
          <span>
            {mode === "login" ? "Masuk dengan Email" : "Buat Akun Gratis"}
          </span>
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-ink/10" />
        <span className="text-[11px] font-semibold text-ink/40 uppercase">
          atau
        </span>
        <div className="h-px flex-1 bg-ink/10" />
      </div>

      <button
        type="button"
        onClick={handleGoogleAuth}
        disabled={loading}
        className="w-full py-2.5 rounded-2xl bg-white hover:bg-canvas border border-ink/15 text-ink font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
      >
        <Mail className="w-4 h-4 text-brand" />
        <span>Lanjutkan dengan Google</span>
      </button>
    </div>
  );
}
