import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const hasSupabase = Boolean(supabaseUrl && serviceRoleKey);

test.describe("Auth, onboarding, and Kantor dashboard", () => {
  test("redirects unauthenticated user from /kantor to /login", async ({
    page,
  }) => {
    await page.goto("/kantor");
    await expect(page).toHaveURL(/\/login\?next=(\/|%2F)kantor/);
    await expect(
      page.getByRole("heading", { name: /Masuk ke Kantor/i })
    ).toBeVisible();
  });

  test.skip(
    !hasSupabase,
    "Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY"
  );

  test("user logs in, completes onboarding ID card, and enters /kantor", async ({
    page,
  }) => {
    const admin = createClient(supabaseUrl!, serviceRoleKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const email = `e2e-fase3-${Date.now()}@example.com`;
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
      await page.goto("/login");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Kata Sandi").fill(password);
      await page.getByRole("button", { name: /Masuk dengan Email/i }).click();

      // New user has no profile yet -> redirected to /onboarding
      await expect(page).toHaveURL(/\/onboarding/, { timeout: 15000 });
      await expect(
        page.getByRole("heading", { name: "Cetak Kartu Pegawai" })
      ).toBeVisible();

      await page.getByLabel("Nama Panggilan").fill("Dita");
      await page.getByRole("button", { name: "Fresh graduate" }).click();
      await page
        .getByRole("button", { name: /Cetak Kartu & Masuk Kantor/i })
        .click();

      // Redirected to /kantor with ID card, Pak Budi greeting, quota, and Pemula tasks
      await expect(page).toHaveURL(/\/kantor$/, { timeout: 15000 });
      await expect(page.getByRole("heading", { name: "Dita" })).toBeVisible();
      await expect(page.getByText(/Pak Budi/i)).toBeVisible();
      await expect(page.getByText(/20 \/ 20 pesan/)).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Level Pemula" })
      ).toBeVisible();
      await expect(page.getByText("Hitung modal awal laci")).toBeVisible();
    } finally {
      await admin.auth.admin.deleteUser(userId);
    }
  });
});
