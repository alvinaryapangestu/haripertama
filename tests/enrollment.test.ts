import { describe, expect, it } from "vitest";
import { getWibDateString } from "@/features/enrollment/queries";
import { enrollSchema, profileSchema } from "@/features/enrollment/schemas";

describe("enrollment and onboarding schemas", () => {
  it("accepts valid onboarding profile input", () => {
    const res = profileSchema.safeParse({
      nama: "  Dita  ",
      status: "Fresh graduate",
      tujuan: "Siap kerja pertama kali",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.nama).toBe("Dita");
    }
  });

  it("rejects short nickname and invalid status", () => {
    const res = profileSchema.safeParse({
      nama: "A",
      status: "Bos",
      tujuan: "Siap kerja pertama kali",
    });
    expect(res.success).toBe(false);
  });

  it("validates trackSlug for enrollment", () => {
    expect(enrollSchema.safeParse({ trackSlug: "kasir-kopi-pagi" }).success).toBe(
      true
    );
    expect(enrollSchema.safeParse({ trackSlug: "" }).success).toBe(false);
  });

  it("formats WIB date as YYYY-MM-DD", () => {
    // 2026-12-30T18:00:00Z is 2026-12-31 01:00 WIB
    const date = new Date("2026-12-30T18:00:00.000Z");
    expect(getWibDateString(date)).toBe("2026-12-31");
  });
});
