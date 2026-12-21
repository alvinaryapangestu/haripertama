import { expect, test } from "@playwright/test";

test("home page renders Hari Pertama branding", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Hari Pertama/);
  await expect(
    page.getByRole("heading", { name: /Rasakan kerja dari hari pertama/i })
  ).toBeVisible();
});
