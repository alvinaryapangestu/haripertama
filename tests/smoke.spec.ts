import { expect, test } from "@playwright/test";

test("home page renders Hari Pertama placeholder", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Hari Pertama" })
  ).toBeVisible();
});
