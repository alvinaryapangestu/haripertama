import { z } from "zod";

export const STATUS_OPTIONS = [
  "Mahasiswa tingkat akhir",
  "Fresh graduate",
  "Pindah bidang",
  "Lainnya",
] as const;

export const TUJUAN_OPTIONS = [
  "Siap kerja pertama kali",
  "Pindah ke bidang baru",
  "Latihan studi kasus",
] as const;

export const profileSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(2, "Nama panggilan minimal 2 karakter.")
    .max(40, "Nama panggilan maksimal 40 karakter."),
  status: z.enum(STATUS_OPTIONS, {
    error: "Pilih status saat ini.",
  }),
  tujuan: z.enum(TUJUAN_OPTIONS, {
    error: "Pilih tujuan simulasi.",
  }),
});

export const enrollSchema = z.object({
  trackSlug: z
    .string()
    .trim()
    .min(1, "Slug jalur wajib diisi.")
    .max(80, "Slug jalur tidak valid."),
});

export type ProfileInput = z.infer<typeof profileSchema>;
export type EnrollInput = z.infer<typeof enrollSchema>;
