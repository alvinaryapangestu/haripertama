-- 0001_initial_schema.sql
-- Skema database awal Hari Pertama sesuai BLUEPRINT.md

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles (terhubung ke auth.users)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nama text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT '',
  tujuan text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Industries
CREATE TABLE public.industries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  nama text NOT NULL,
  urutan int NOT NULL DEFAULT 0
);

-- 3. Companies
CREATE TABLE public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  industry_id uuid NOT NULL REFERENCES public.industries(id) ON DELETE RESTRICT,
  nama text NOT NULL,
  profil text NOT NULL DEFAULT '',
  is_fictional boolean NOT NULL DEFAULT true
);

-- 4. Tracks
CREATE TABLE public.tracks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
  slug text UNIQUE NOT NULL,
  divisi text NOT NULL,
  persona_atasan text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'coming_soon'))
);

-- 5. Levels
CREATE TABLE public.levels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  track_id uuid NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  urutan int NOT NULL,
  nama text NOT NULL,
  is_free boolean NOT NULL DEFAULT false,
  UNIQUE (track_id, urutan)
);

-- 6. Tasks
CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  level_id uuid NOT NULL REFERENCES public.levels(id) ON DELETE CASCADE,
  urutan int NOT NULL,
  judul text NOT NULL,
  modul_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  brief_md text NOT NULL DEFAULT '',
  data_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  tipe_jawaban text NOT NULL DEFAULT 'text',
  versi int NOT NULL DEFAULT 1,
  UNIQUE (level_id, urutan)
);

-- 7. Task Rubrics (hanya diakses server)
CREATE TABLE public.task_rubrics (
  task_id uuid PRIMARY KEY REFERENCES public.tasks(id) ON DELETE CASCADE,
  kriteria_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  contoh_jawaban text NOT NULL DEFAULT '',
  nilai_lulus int NOT NULL DEFAULT 70,
  kunci_json jsonb
);

-- 8. Enrollments
CREATE TABLE public.enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  track_id uuid NOT NULL REFERENCES public.tracks(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'active',
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE (user_id, track_id)
);

-- 9. Attempts
CREATE TABLE public.attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE RESTRICT,
  jawaban text NOT NULL,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'graded', 'failed')),
  skor int CHECK (skor >= 0 AND skor <= 100),
  feedback_json jsonb,
  task_versi int NOT NULL DEFAULT 1,
  idempotency_key text UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 10. Messages
CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE RESTRICT,
  pengirim text NOT NULL CHECK (pengirim IN ('user', 'ai')),
  isi text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 11. Plans
CREATE TABLE public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kode text UNIQUE NOT NULL,
  nama text NOT NULL,
  harga_idr int NOT NULL CHECK (harga_idr > 0),
  durasi_hari int NOT NULL CHECK (durasi_hari > 0),
  aktif boolean NOT NULL DEFAULT true
);

-- 12. Orders
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code text UNIQUE NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE RESTRICT,
  amount_idr int NOT NULL CHECK (amount_idr > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'expired', 'failed', 'refunded')),
  snap_token text,
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);

-- 13. Payment Events (hanya diakses server)
CREATE TABLE public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  status text NOT NULL,
  payload_json jsonb NOT NULL,
  signature_valid boolean NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);

-- 14. Access Passes
CREATE TABLE public.access_passes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id uuid UNIQUE NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  revoked_at timestamptz
);

-- 15. AI Usage (log pemakaian AI)
CREATE TABLE public.ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  jenis text NOT NULL CHECK (jenis IN ('chat', 'grade')),
  model text NOT NULL,
  token_in int NOT NULL DEFAULT 0,
  token_out int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 16. Quota Counters (WIB date atomic counter)
CREATE TABLE public.quota_counters (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tanggal date NOT NULL,
  chat_terpakai int NOT NULL DEFAULT 0 CHECK (chat_terpakai >= 0),
  PRIMARY KEY (user_id, tanggal)
);

-- 17. Certificates
CREATE TABLE public.certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id uuid UNIQUE NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
  kode text UNIQUE NOT NULL,
  skor_rata numeric(5, 2) NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes untuk query umum
CREATE INDEX idx_companies_industry ON public.companies(industry_id);
CREATE INDEX idx_tracks_company ON public.tracks(company_id);
CREATE INDEX idx_levels_track ON public.levels(track_id);
CREATE INDEX idx_tasks_level ON public.tasks(level_id);
CREATE INDEX idx_enrollments_user ON public.enrollments(user_id);
CREATE INDEX idx_attempts_enrollment_task ON public.attempts(enrollment_id, task_id, created_at DESC);
CREATE INDEX idx_messages_enrollment_task ON public.messages(enrollment_id, task_id, created_at ASC);
CREATE INDEX idx_orders_user ON public.orders(user_id, created_at DESC);
CREATE INDEX idx_access_passes_user_ends ON public.access_passes(user_id, ends_at DESC);
CREATE INDEX idx_ai_usage_user_created ON public.ai_usage(user_id, created_at DESC);

-- Fungsi atomik untuk menaikkan kuota chat sebelum memanggil AI
CREATE OR REPLACE FUNCTION public.consume_chat_quota(
  p_user_id uuid,
  p_tanggal date,
  p_limit int
)
RETURNS TABLE (allowed boolean, new_count int)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count int;
BEGIN
  INSERT INTO public.quota_counters (user_id, tanggal, chat_terpakai)
  VALUES (p_user_id, p_tanggal, 0)
  ON CONFLICT (user_id, tanggal) DO NOTHING;

  UPDATE public.quota_counters
  SET chat_terpakai = chat_terpakai + 1
  WHERE user_id = p_user_id
    AND tanggal = p_tanggal
    AND chat_terpakai < p_limit
  RETURNING chat_terpakai INTO v_count;

  IF FOUND THEN
    RETURN QUERY SELECT true, v_count;
  ELSE
    SELECT chat_terpakai INTO v_count
    FROM public.quota_counters
    WHERE user_id = p_user_id AND tanggal = p_tanggal;
    RETURN QUERY SELECT false, COALESCE(v_count, p_limit);
  END IF;
END;
$$;

-- Fungsi atomik untuk mengembalikan kuota chat jika panggilan AI gagal
CREATE OR REPLACE FUNCTION public.refund_chat_quota(
  p_user_id uuid,
  p_tanggal date
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.quota_counters
  SET chat_terpakai = GREATEST(0, chat_terpakai - 1)
  WHERE user_id = p_user_id
    AND tanggal = p_tanggal;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_chat_quota(uuid, date, int) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.refund_chat_quota(uuid, date) FROM PUBLIC, anon, authenticated;
