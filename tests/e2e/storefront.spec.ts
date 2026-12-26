import { expect, test, type Page } from "@playwright/test";

declare global {
  interface Window {
    __absTurnstileCallback?: (token: string) => void;
  }
}

const expectedGovernorates = {
  fr: [
    ["tunis", "Tunis"],
    ["ariana", "Ariana"],
    ["ben_arous", "Ben Arous"],
    ["manouba", "Manouba"],
    ["nabeul", "Nabeul"],
    ["zaghouan", "Zaghouan"],
    ["bizerte", "Bizerte"],
    ["beja", "Béja"],
    ["jendouba", "Jendouba"],
    ["kef", "Le Kef"],
    ["siliana", "Siliana"],
    ["sousse", "Sousse"],
    ["monastir", "Monastir"],
    ["mahdia", "Mahdia"],
    ["sfax", "Sfax"],
    ["kairouan", "Kairouan"],
    ["kasserine", "Kasserine"],
    ["sidi_bouzid", "Sidi Bouzid"],
    ["gabes", "Gabès"],
    ["medenine", "Médenine"],
    ["tataouine", "Tataouine"],
    ["gafsa", "Gafsa"],
    ["tozeur", "Tozeur"],
    ["kebili", "Kébili"],
  ],
  ar: [
    ["tunis", "تونس"],
    ["ariana", "أريانة"],
    ["ben_arous", "بن عروس"],
    ["manouba", "منوبة"],
    ["nabeul", "نابل"],
    ["zaghouan", "زغوان"],
    ["bizerte", "بنزرت"],
    ["beja", "باجة"],
    ["jendouba", "جندوبة"],
    ["kef", "الكاف"],
    ["siliana", "سليانة"],
    ["sousse", "سوسة"],
    ["monastir", "المنستير"],
    ["mahdia", "المهدية"],
    ["sfax", "صفاقس"],
    ["kairouan", "القيروان"],
    ["kasserine", "القصرين"],
    ["sidi_bouzid", "سيدي بوزيد"],
    ["gabes", "قابس"],
    ["medenine", "مدنين"],
    ["tataouine", "تطاوين"],
    ["gafsa", "قفصة"],
    ["tozeur", "توزر"],
    ["kebili", "قبلي"],
  ],
} as const;

async function seedCheckoutCart(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "abs-cart",
      JSON.stringify([
        {
          product: {
            id: "550e8400-e29b-41d4-a716-446655440000",
            name_fr: "Produit de test",
            name_ar: "منتج تجريبي",
            price: 1000000,
            image_url: null,
            stock: 5,
          },
          quantity: 1,
        },
      ]),
    );
  });
}

test("storefront routes render without overflow across locales and viewports", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(120_000);
  const localeCookieUrl = baseURL ?? "http://127.0.0.1:3100";
  const viewports = [320, 360, 375, 390, 430, 768, 1024, 1440];
  const routes = [
    "/",
    "/products",
    "/cart",
    "/checkout",
    "/track",
    "/order-success",
  ];

  for (const locale of ["fr", "ar"] as const) {
    await page.context().addCookies([
      { name: "NEXT_LOCALE", value: locale, url: localeCookieUrl },
    ]);

    for (const width of viewports) {
      await page.setViewportSize({ width, height: 844 });
      for (const route of routes) {
        await page.goto(route);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await expect(page.locator("html")).toHaveAttribute(
          "dir",
          locale === "ar" ? "rtl" : "ltr",
        );
        await expect(page.locator("header")).toBeVisible();
        const dimensions = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          content: document.documentElement.scrollWidth,
        }));
        expect(
          dimensions.content,
          `${locale} ${route} at ${width}px`,
        ).toBeLessThanOrEqual(dimensions.viewport);
      }
    }
  }
});

test("mobile navigation opens and exposes storefront links", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await page.getByRole("button", { name: "Ouvrir le menu" }).click();
  await expect(
    page.getByRole("navigation").getByRole("link", { name: "Boutique" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("navigation")
      .getByRole("link", { name: "Suivi de commande" }),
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

test("admin login is localized and responsive", async ({ page, baseURL }) => {
  test.setTimeout(60_000);
  const localeCookieUrl = baseURL ?? "http://127.0.0.1:3100";
  const viewports = [320, 360, 375, 390, 430, 768, 1024, 1440];

  for (const locale of ["fr", "ar"] as const) {
    await page.context().addCookies([
      { name: "NEXT_LOCALE", value: locale, url: localeCookieUrl },
    ]);

    for (const width of viewports) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/admin/login");
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("html")).toHaveAttribute(
        "dir",
        locale === "ar" ? "rtl" : "ltr",
      );
      await expect(
        page.getByLabel(locale === "ar" ? "البريد الإلكتروني" : "Adresse e-mail"),
      ).toBeVisible();

      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
      }));
      expect(
        dimensions.content,
        `${locale} admin login at ${width}px`,
      ).toBeLessThanOrEqual(dimensions.viewport);
    }
  }
});

test("checkout requires a governorate and localizes all 24 canonical options", async ({
  page,
  baseURL,
}) => {
  await seedCheckoutCart(page);
  const viewports = [320, 360, 375, 390, 430, 768, 1024, 1440];
  const localeCookieUrl = baseURL ?? "http://127.0.0.1:3100";

  for (const locale of ["fr", "ar"] as const) {
    await page.context().addCookies([
      { name: "NEXT_LOCALE", value: locale, url: localeCookieUrl },
    ]);
    await page.goto("/checkout");
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.locator("html")).toHaveAttribute(
      "dir",
      locale === "ar" ? "rtl" : "ltr",
    );

    const label = locale === "ar" ? "الولاية" : "Gouvernorat";
    const select = page.getByRole("combobox", { name: label });
    await expect(select).toHaveAttribute("required", "");
    await expect(select).toHaveValue("");
    await expect
      .poll(() =>
        select.evaluate((element: HTMLSelectElement) => element.checkValidity()),
      )
      .toBe(false);

    const options = await select.locator("option").evaluateAll((elements) =>
      elements
        .filter((element) => (element as HTMLOptionElement).value)
        .map((element) => [
          (element as HTMLOptionElement).value,
          element.textContent?.trim() ?? "",
        ]),
    );
    expect(options).toEqual(expectedGovernorates[locale]);

    await select.selectOption("tunis");
    await expect(select).toHaveValue("tunis");
    await expect
      .poll(() =>
        select.evaluate((element: HTMLSelectElement) => element.checkValidity()),
      )
      .toBe(true);

    for (const width of viewports) {
      await page.setViewportSize({ width, height: 844 });
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
      }));
      expect(dimensions.content, `${locale} checkout at ${width}px`).toBeLessThanOrEqual(
        dimensions.viewport,
      );
    }
  }
});

test("checkout submits the selected canonical governorate ID", async ({
  page,
  baseURL,
}) => {
  await seedCheckoutCart(page);
  const localeCookieUrl = baseURL ?? "http://127.0.0.1:3100";
  await page.context().addCookies([
    { name: "NEXT_LOCALE", value: "fr", url: localeCookieUrl },
  ]);
  await page.route(
    "https://challenges.cloudflare.com/turnstile/v0/api.js**",
    (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: `window.turnstile = {
          render: (_container, options) => {
            window.__absTurnstileCallback = options.callback;
            return "test-widget";
          },
          remove: () => {}
        };`,
      }),
  );

  let submittedPayload: Record<string, unknown> | undefined;
  await page.route("**/api/checkout", async (route) => {
    submittedPayload = route.request().postDataJSON() as Record<
      string,
      unknown
    >;
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ redirectUrl: "/products" }),
    });
  });

  await page.goto("/checkout");
  const select = page.getByRole("combobox", { name: "Gouvernorat" });
  await expect(select).toBeVisible();
  await select.selectOption("sidi_bouzid");
  await page.getByLabel("Nom complet").fill("Test Customer");
  await page.getByLabel("Numéro de téléphone").fill("+21612345678");
  await page.getByLabel("Adresse complète").fill("10 Test Street, Tunis");

  if ((await page.locator('[aria-label="Vérification anti-robot"]').count()) > 0) {
    await page.waitForFunction(
      () => typeof window.__absTurnstileCallback === "function",
    );
    await page.evaluate(() =>
      window.__absTurnstileCallback?.("test-turnstile-token"),
    );
  }

  await page.getByRole("button", { name: "Confirmer la commande" }).click();
  await expect(page).toHaveURL(/\/products$/);
  expect(submittedPayload).toMatchObject({
    customer_governorate: "sidi_bouzid",
  });
});

test("checkout displays a localized message when the order service returns 503", async ({
  page,
  baseURL,
}) => {
  await seedCheckoutCart(page);
  const localeCookieUrl = baseURL ?? "http://127.0.0.1:3100";
  await page.context().addCookies([
    { name: "NEXT_LOCALE", value: "fr", url: localeCookieUrl },
  ]);
  await page.route(
    "https://challenges.cloudflare.com/turnstile/v0/api.js**",
    (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: `window.turnstile = {
          render: (_container, options) => {
            window.__absTurnstileCallback = options.callback;
            return "test-widget";
          },
          remove: () => {}
        };`,
      }),
  );
  await page.route("**/api/checkout", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "service_unavailable" }),
    }),
  );

  await page.goto("/checkout");
  await page.getByRole("combobox", { name: "Gouvernorat" }).selectOption("sousse");
  await page.getByLabel("Nom complet").fill("Test Customer");
  await page.getByLabel("Numéro de téléphone").fill("+21612345678");
  await page.getByLabel("Adresse complète").fill("10 Test Street, Sousse");

  if ((await page.locator('[aria-label="Vérification anti-robot"]').count()) > 0) {
    await page.waitForFunction(
      () => typeof window.__absTurnstileCallback === "function",
    );
    await page.evaluate(() =>
      window.__absTurnstileCallback?.("test-turnstile-token"),
    );
  }

  await page.getByRole("button", { name: "Confirmer la commande" }).click();
  await expect(
    page.getByText("Le service de commande est momentanément indisponible.", {
      exact: true,
    }),
  ).toBeVisible();
});
