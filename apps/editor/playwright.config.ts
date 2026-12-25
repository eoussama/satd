import process from "node:process";

import { defineConfig, devices } from "@playwright/test";



/*
 * The end-to-end tests (test/e2e) drive the built editor, served as it is published.
 * They run against `vite preview` of dist/, so the editor has to be built first:
 * `pnpm check` builds before it runs them, and on its own, `pnpm build && pnpm test:e2e`.
 * The preview is served on port 4173, or on the one E2E_PORT names, for when something else has that one.
 */

const PORT = Number(process.env.E2E_PORT ?? 4173);

export default defineConfig({
  testDir: "test/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    // A failure is run again in CI, and traced then.
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: `pnpm exec vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
