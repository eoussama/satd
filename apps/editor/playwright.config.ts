import process from "node:process";

import { defineConfig, devices } from "@playwright/test";

import { EMPTY_TAB, VISITED } from "./test/e2e/helpers/visit.helper.ts";
import "@satd/language/english";



/*
 * The end-to-end tests (test/e2e) drive the built editor, served the way it is published.
 *
 * They run against a build of their own, made in the "e2e" mode into test/e2e/dist and served by `vite preview`.
 * That mode is the editor as it is published plus one thing: `window.__SATD__`, which hands a test the stores
 * (src/core/e2e/hook.helper.ts), so that it can drive the mouse, the wheel and the keyboard like a user and then read
 * what no pixel tells exactly, such as where the camera is. The build people use is made in another mode and holds no such thing.
 * The preview is served on port 4173, or on the one E2E_PORT names, for when something else has that one.
 *
 * The build registers a service worker, as the published one does, and the tests block it: each test starts from a browser
 * that kept nothing but that the editor was there before, and none waits for a worker to keep the editor. The one spec that tests the worker allows it,
 * and serves a copy of the build of its own (test/e2e/pwa.spec.ts).
 *
 * The tests read lists of the editor's own, whose names are said in a language. They have it in English, as the browser they run in asks for.
 */

const PORT = Number(process.env.E2E_PORT) || 4173;
const OUT_DIR = "test/e2e/dist";
const ORIGIN = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "test/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: ORIGIN,
    // The editor asks how it is to start in a browser it was never in. A test that is about that starts with nothing (test/e2e/helpers/visit.helper.ts).
    storageState: { cookies: [], origins: [{ origin: ORIGIN, localStorage: [VISITED, ...EMPTY_TAB] }] },
    // A failure is run again in CI, and traced then.
    trace: "on-first-retry",
    serviceWorkers: "block",
    // The editor is as light or as dark as the system is. The tests have a dark one, but for those of the theme (test/e2e/theme.spec.ts).
    colorScheme: "dark",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: `pnpm exec vite build --mode e2e --outDir ${OUT_DIR} && pnpm exec vite preview --outDir ${OUT_DIR} --port ${PORT} --strictPort`,
    url: `${ORIGIN}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
