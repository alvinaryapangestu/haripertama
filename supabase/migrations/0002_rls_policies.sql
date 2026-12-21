-- 0002_rls_policies.sql
-- Aktifkan RLS di semua tabel dan terapkan aturan akses ketat sesuai BLUEPRINT.md

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.industries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_rubrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.access_passes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quota_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

-- Profiles: hanya bisa baca/buat/ubah profil sendiri; role tidak boleh diubah ke admin oleh user
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id AND role = 'user');

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = 'user');

-- Katalog publik: industries, companies, tracks (published/coming_soon), levels, plans (aktif)
CREATE POLICY "industries_select_public"
  ON public.industries FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "companies_select_public"
  ON public.companies FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "tracks_select_public"
  ON public.tracks FOR SELECT
  TO anon, authenticated
  USING (status IN ('published', 'coming_soon'));

CREATE POLICY "levels_select_public"
  ON public.levels FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.tracks t
      WHERE t.id = levels.track_id
        AND t.status IN ('published', 'coming_soon')
    )
  );

CREATE POLICY "plans_select_public"
  ON public.plans FOR SELECT
  TO anon, authenticated
  USING (aktif = true);

-- Tasks: hanya level gratis yang boleh dibaca langsung dari client;
-- tugas berbayar dikirim lewat server setelah cek hak akses.
CREATE POLICY "tasks_select_free_only"
  ON public.tasks FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.levels l
      JOIN public.tracks t ON t.id = l.track_id
      WHERE l.id = tasks.level_id
        AND l.is_free = true
        AND t.status = 'published'
    )
  );

-- task_rubrics & payment_events: TIDAK ada policy untuk anon/authenticated (ditolak total dari browser)

-- Enrollments: user hanya bisa baca miliknya sendiri (penulisan lewat server)
CREATE POLICY "enrollments_select_own"
  ON public.enrollments FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Attempts: user hanya bisa baca percobaan dari enrollment miliknya
CREATE POLICY "attempts_select_own"
  ON public.attempts FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.enrollments e
      WHERE e.id = attempts.enrollment_id
        AND e.user_id = auth.uid()
    )
  );

-- Messages: user hanya bisa baca chat dari enrollment miliknya
CREATE POLICY "messages_select_own"
  ON public.messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.enrollments e
      WHERE e.id = messages.enrollment_id
        AND e.user_id = auth.uid()
    )
  );

-- Orders: user hanya bisa baca order miliknya
CREATE POLICY "orders_select_own"
  ON public.orders FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Access passes: user hanya bisa baca pass miliknya
CREATE POLICY "access_passes_select_own"
  ON public.access_passes FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- AI usage: user hanya bisa baca log miliknya
CREATE POLICY "ai_usage_select_own"
  ON public.ai_usage FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Quota counters: user hanya bisa baca kuota miliknya
CREATE POLICY "quota_counters_select_own"
  ON public.quota_counters FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Certificates: user hanya bisa baca sertifikat dari enrollment miliknya
-- (verifikasi publik memakai endpoint server /api/certificates/:kode)
CREATE POLICY "certificates_select_own"
  ON public.certificates FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.enrollments e
      WHERE e.id = certificates.enrollment_id
        AND e.user_id = auth.uid()
    )
  );

-- Explicit table privileges (defense-in-depth bersama RLS)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

GRANT SELECT ON public.industries, public.companies, public.tracks, public.levels, public.plans TO anon, authenticated;
GRANT SELECT ON public.tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.enrollments, public.attempts, public.messages, public.orders, public.access_passes, public.ai_usage, public.quota_counters, public.certificates TO authenticated;

