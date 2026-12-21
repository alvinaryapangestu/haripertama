export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "user" | "admin";
export type TrackStatus = "draft" | "published" | "coming_soon";
export type AttemptStatus = "submitted" | "graded" | "failed";
export type MessageSender = "user" | "ai";
export type OrderStatus =
  | "pending"
  | "paid"
  | "expired"
  | "failed"
  | "refunded";
export type AiUsageKind = "chat" | "grade";

export interface ProfileRow {
  id: string;
  nama: string;
  status: string;
  tujuan: string;
  role: UserRole;
  created_at: string;
}

export interface IndustryRow {
  id: string;
  slug: string;
  nama: string;
  urutan: number;
}

export interface CompanyRow {
  id: string;
  industry_id: string;
  nama: string;
  profil: string;
  is_fictional: boolean;
}

export interface TrackRow {
  id: string;
  company_id: string;
  slug: string;
  divisi: string;
  persona_atasan: string;
  status: TrackStatus;
}

export interface LevelRow {
  id: string;
  track_id: string;
  urutan: number;
  nama: string;
  is_free: boolean;
}

export interface TaskRow {
  id: string;
  level_id: string;
  urutan: number;
  judul: string;
  modul_json: Json;
  brief_md: string;
  data_json: Json;
  tipe_jawaban: string;
  versi: number;
}

export interface TaskRubricRow {
  task_id: string;
  kriteria_json: Json;
  contoh_jawaban: string;
  nilai_lulus: number;
  kunci_json: Json | null;
}

export interface EnrollmentRow {
  id: string;
  user_id: string;
  track_id: string;
  status: string;
  started_at: string;
  completed_at: string | null;
}

export interface AttemptRow {
  id: string;
  enrollment_id: string;
  task_id: string;
  jawaban: string;
  status: AttemptStatus;
  skor: number | null;
  feedback_json: Json | null;
  task_versi: number;
  idempotency_key: string;
  created_at: string;
}

export interface MessageRow {
  id: string;
  enrollment_id: string;
  task_id: string;
  pengirim: MessageSender;
  isi: string;
  created_at: string;
}

export interface PlanRow {
  id: string;
  kode: string;
  nama: string;
  harga_idr: number;
  durasi_hari: number;
  aktif: boolean;
}

export interface OrderRow {
  id: string;
  order_code: string;
  user_id: string;
  plan_id: string;
  amount_idr: number;
  status: OrderStatus;
  snap_token: string | null;
  created_at: string;
  paid_at: string | null;
}

export interface PaymentEventRow {
  id: string;
  order_id: string;
  status: string;
  payload_json: Json;
  signature_valid: boolean;
  received_at: string;
}

export interface AccessPassRow {
  id: string;
  user_id: string;
  order_id: string;
  starts_at: string;
  ends_at: string;
  revoked_at: string | null;
}

export interface AiUsageRow {
  id: string;
  user_id: string;
  jenis: AiUsageKind;
  model: string;
  token_in: number;
  token_out: number;
  created_at: string;
}

export interface QuotaCounterRow {
  user_id: string;
  tanggal: string;
  chat_terpakai: number;
}

export interface CertificateRow {
  id: string;
  enrollment_id: string;
  kode: string;
  skor_rata: number;
  issued_at: string;
}
