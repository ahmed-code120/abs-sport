import { defineConfig } from "@playwright/test";

const stagingUrl = process.env.E2E_SUPABASE_URL;
const stagingKey = process.env.E2E_SUPABASE_PUBLISHABLE_KEY;

if (!process.env.PLAYWRIGHT_BASE_URL && (!stagingUrl || !stagingKey)) {
  throw new Error(
    "Set PLAYWRIGHT_BASE_URL to an isolated staging deployment, or configure E2E_SUPABASE_URL and E2E_SUPABASE_PUBLISHABLE_KEY.",
  );
}

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3100",
    trace: "retain-on-failure",
  },
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
        url: "http://127.0.0.1:3100",
        reuseExistingServer: !process.env.CI,
        env: {
          NEXT_PUBLIC_SUPABASE_URL: stagingUrl!,
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: stagingKey!,
        },
      },
});
