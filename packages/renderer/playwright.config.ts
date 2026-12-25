import process from "node:process";

import { defineConfig, devices } from "@playwright/test";



/*
 * The browser tests (test/e2e) drive the page of test/browser in Chromium, where the renderer draws with a real
 * WebGL2 context. Software GL is enough for them: they hold pixels to pixels, and take no picture of the screen.
 * The page is built first and served as built. The port is the one SATD_RENDERER_PORT names, so that these tests
 * can run beside those of the editor.
 */

const PORT = Number(process.env.SATD_RENDERER_PORT ?? 4183);

export default defineConfig({
  testDir: "test/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  // A scene of hundreds of thousands of quads takes the software paint a while.
  timeout: 120_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    // A failure is run again in CI, and traced then.
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: `pnpm exec vite build && pnpm exec vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
