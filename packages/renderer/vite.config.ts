import { defineConfig } from "vite";



/*
 * The page of the browser tests (test/browser): a canvas, the renderer and the software paint side by side.
 * It is built into test/browser/dist and served from there, as the tests of playwright.config.ts drive it.
 */
export default defineConfig({
  root: "test/browser",
  // Relative asset URLs, so the build works from any path.
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
