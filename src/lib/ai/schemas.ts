import { z } from "zod";

export const graderCriterionSchema = z.object({
  id: z.string().min(1),
  skor: z.number().min(0).max(100),
  alasan: z.string().min(1),
});

export const graderOutputSchema = z.object({
  kriteria: z.array(graderCriterionSchema).min(1),
  kekuatan: z.array(z.string()),
  perbaikan: z.array(z.string()),
  komentar_atasan: z.string().min(1),
});

export type GraderOutput = z.infer<typeof graderOutputSchema>;

export const chatRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Pesan tidak boleh kosong.")
    .max(1000, "Pesan maksimal 1.000 karakter."),
});

export const submitRequestSchema = z.object({
  jawaban: z
    .string()
    .trim()
    .min(1, "Jawaban tidak boleh kosong.")
    .max(4000, "Jawaban maksimal 4.000 karakter."),
  idempotencyKey: z.string().trim().min(8).max(120),
  retryAttemptId: z.string().uuid().optional(),
});
