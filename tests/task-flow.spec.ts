import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const hasSupabase = Boolean(supabaseUrl && serviceRoleKey);

test.describe("Task workspace: Mode Belajar, Mode Praktik, and MiniSheet", () => {
  test.skip(
    !hasSupabase,
    "Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY"
  );

  test("user opens Pemula task 1, tests Mode Belajar quiz, and uses Excel MiniSheet in Mode Praktik", async ({
    page,
  }) => {
    const admin = createClient(supabaseUrl!, serviceRoleKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const email = `e2e-fase4-${Date.now()}@example.com`;
    const password = "TestPassword!123";
    const { data: created, error: createErr } =
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
    expect(createErr).toBeNull();
    const userId = created.user!.id;

    try {
      await admin.from("profiles").insert({
        id: userId,
        nama: "Bima",
        status: "Fresh graduate",
        tujuan: "Siap kerja pertama kali",
        role: "user",
      });

      await page.goto("/login");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Kata Sandi").fill(password);
      await page.getByRole("button", { name: /Masuk dengan Email/i }).click();

      await expect(page).toHaveURL(/\/kantor$/, { timeout: 15000 });

      // Open Task 1 (Hitung modal awal laci)
      await page.getByRole("link", { name: /Kerjakan/i }).first().click();
      await expect(page).toHaveURL(/\/kantor\/tugas\//, { timeout: 15000 });
      await expect(
        page.getByRole("heading", { name: "Hitung modal awal laci" })
      ).toBeVisible();

      // Mode Belajar is active by default
      await expect(page.getByText(/Langkah Standar \(SOP\)/i)).toBeVisible();
      await page.getByRole("button", { name: /Lanjut ke Mode Praktik/i }).click();

      // Mode Praktik shows Brief & MiniSheet (Excel)
      await expect(
        page.getByText(/Lembar Kerja Kasir \(Ala Excel\)/i)
      ).toBeVisible();
      await page.getByRole("button", { name: /Masukkan ke Jawaban/i }).click();

      const textarea = page.locator("textarea");
      await expect(textarea).toHaveValue(/Total Fisik \| 500000/);
    } finally {
      await admin.auth.admin.deleteUser(userId);
    }
  });
});
