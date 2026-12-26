import { expect, test } from "@playwright/test";

test("public storefront routes render in French without horizontal overflow", async ({
  page,
}) => {
  for (const route of ["/", "/products", "/cart", "/track"]) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route);

    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.locator("header")).toBeVisible();
    const widths = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(widths.content).toBeLessThanOrEqual(widths.viewport);
  }
});

test("mobile navigation opens and exposes storefront links", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await page.getByRole("button", { name: "Ouvrir le menu" }).click();
  await expect(page.getByRole("link", { name: "Boutique" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Suivi de commande" }),
  ).toBeVisible();
});

test("dashboard routes redirect anonymous visitors to sign-in", async ({
  page,
}) => {
  await page.goto("/admin/dashboard");
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(
    page.getByRole("heading", { name: "Administration" }),
  ).toBeVisible();
});
