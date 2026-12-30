import { generateGraderJson } from "@/lib/ai/adapter";
import { buildGraderPrompt } from "@/lib/ai/prompts";
import { graderOutputSchema, type GraderOutput } from "@/lib/ai/schemas";

export interface RubricCriterion {
  id: string;
  nama?: string;
  bobot: number;
}

export interface NumericCheckResult {
  totalChecks: number;
  matchedCount: number;
  scorePercent: number;
  missingValues: number[];
}

export function extractNumbersFromAnswer(jawaban: string): Set<number> {
  const found = new Set<number>();
  // Tangkap angka seperti 500.000, 500000, 1.240.000, -50.000, 0
  const matches = jawaban.match(/-?\d{1,3}(?:\.\d{3})+|-?\d+/g) ?? [];
  for (const raw of matches) {
    const normalized = raw.replace(/\./g, "");
    const num = Number(normalized);
    if (Number.isFinite(num)) {
      found.add(num);
      found.add(Math.abs(num));
    }
  }
  return found;
}

export function checkNumericAnswerKeys(
  jawaban: string,
  kunciJson: Record<string, unknown> | null
): NumericCheckResult {
  if (!kunciJson) {
    return {
      totalChecks: 0,
      matchedCount: 0,
      scorePercent: 100,
      missingValues: [],
    };
  }

  const expectedEntries = Object.entries(kunciJson).filter(
    ([, val]) => typeof val === "number"
  ) as Array<[string, number]>;

  if (expectedEntries.length === 0) {
    return {
      totalChecks: 0,
      matchedCount: 0,
      scorePercent: 100,
      missingValues: [],
    };
  }

  const numbersInAnswer = extractNumbersFromAnswer(jawaban);
  const missingValues: number[] = [];
  let matchedCount = 0;

  for (const [, expectedVal] of expectedEntries) {
    if (
      numbersInAnswer.has(expectedVal) ||
      numbersInAnswer.has(Math.abs(expectedVal))
    ) {
      matchedCount += 1;
    } else {
      missingValues.push(expectedVal);
    }
  }

  const scorePercent = Math.round(
    (matchedCount / expectedEntries.length) * 100
  );

  return {
    totalChecks: expectedEntries.length,
    matchedCount,
    scorePercent,
    missingValues,
  };
}

export function computeFinalScore(params: {
  llmOutput: GraderOutput;
  kriteria: RubricCriterion[];
  numericCheck: NumericCheckResult;
  nilaiLulus: number;
}): {
  totalScore: number;
  passed: boolean;
  kriteriaBreakdown: Array<{ id: string; skor: number; alasan: string }>;
} {
  const { llmOutput, kriteria, numericCheck, nilaiLulus } = params;

  const llmMap = new Map(
    llmOutput.kriteria.map((k) => [k.id, { skor: k.skor, alasan: k.alasan }])
  );

  let weightedSum = 0;
  let totalWeight = 0;
  const kriteriaBreakdown: Array<{ id: string; skor: number; alasan: string }> =
    [];

  for (const item of kriteria) {
    const weight = item.bobot > 0 ? item.bobot : 1;
    totalWeight += weight;

    const fromLlm = llmMap.get(item.id);
    let skor = Math.min(100, Math.max(0, Math.round(fromLlm?.skor ?? 0)));
    let alasan = fromLlm?.alasan ?? "Dinilai berdasarkan rubrik.";

    // Untuk tugas hitungan, skor kriteria ketepatan_hitung diputuskan server dari kunci_json
    if (numericCheck.totalChecks > 0 && item.id === "ketepatan_hitung") {
      skor = numericCheck.scorePercent;
      alasan =
        numericCheck.missingValues.length === 0
          ? "Seluruh angka perhitungan sesuai kunci."
          : `Angka perhitungan belum lengkap/tepat (${numericCheck.matchedCount}/${numericCheck.totalChecks} cocok).`;
    }

    weightedSum += skor * weight;
    kriteriaBreakdown.push({ id: item.id, skor, alasan });
  }

  const totalScore =
    totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0;

  return {
    totalScore,
    passed: totalScore >= nilaiLulus,
    kriteriaBreakdown,
  };
}

function parseJsonResponse(rawText: string): unknown {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

export async function gradeSubmissionWithRetry(params: {
  jawaban: string;
  kriteriaJson: RubricCriterion[];
  contohJawaban: string;
  nilaiLulus: number;
  kunciJson: Record<string, unknown> | null;
}): Promise<
  | {
      ok: true;
      totalScore: number;
      passed: boolean;
      feedback: GraderOutput;
      model: string;
      tokenIn: number;
      tokenOut: number;
    }
  | { ok: false; error: string }
> {
  const prompt = buildGraderPrompt({
    kriteriaJson: params.kriteriaJson,
    contohJawaban: params.contohJawaban,
    jawaban: params.jawaban,
  });

  const numericCheck = checkNumericAnswerKeys(params.jawaban, params.kunciJson);

  let lastError = "Gagal menilai jawaban.";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await generateGraderJson({ prompt });
      const parsedJson = parseJsonResponse(res.text);
      const validated = graderOutputSchema.safeParse(parsedJson);

      if (!validated.success) {
        lastError = "Format penilaian AI tidak sesuai skema.";
        continue;
      }

      const scored = computeFinalScore({
        llmOutput: validated.data,
        kriteria: params.kriteriaJson,
        numericCheck,
        nilaiLulus: params.nilaiLulus,
      });

      return {
        ok: true,
        totalScore: scored.totalScore,
        passed: scored.passed,
        feedback: {
          ...validated.data,
          kriteria: scored.kriteriaBreakdown,
        },
        model: res.model,
        tokenIn: res.tokenIn,
        tokenOut: res.tokenOut,
      };
    } catch (err) {
      lastError =
        err instanceof Error ? err.message : "AI penilai tidak merespons.";
    }
  }

  return { ok: false, error: lastError };
}
