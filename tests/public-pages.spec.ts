import { expect, test } from "@playwright/test";

test.describe("Public pages on 360px mobile viewport", () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test("Beranda, Katalog Jalur, and Detail Jalur render cleanly without horizontal overflow", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: /Rasakan kerja dari hari pertama/i,
      })
    ).toBeVisible();

    const homeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(homeOverflow).toBe(false);

    // Navigate to Katalog Jalur
    await page.getByRole("link", { name: /Pilih jalur/i }).click();
    await expect(
      page.getByRole("heading", { name: "Katalog Jalur" })
    ).toBeVisible();

    const catalogOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(catalogOverflow).toBe(false);

    // Filter test
    await page.getByRole("tab", { name: "Keuangan" }).click();
    await expect(
      page.getByRole("heading", { name: "Accounting Staff", exact: true })
    ).toBeVisible();
    await page.getByRole("tab", { name: "F&B" }).click();
    await expect(
      page.getByRole("heading", { name: "Kasir", exact: true })
    ).toBeVisible();

    // Navigate to Detail Jalur
    await page.getByRole("link", { name: /Lihat Detail Jalur/i }).click();
    await expect(
      page.getByRole("heading", { name: "Kasir di PT Kopi Pagi" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Pemula", exact: true })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Menengah", exact: true })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Advanced", exact: true })
    ).toBeVisible();

    const detailOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(detailOverflow).toBe(false);
  });
});
