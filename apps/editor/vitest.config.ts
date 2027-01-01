import { mergeConfig } from "vite";
import { defineProject } from "vitest/config";

import viteConfig from "./vite.config.ts";



export default mergeConfig(viteConfig, defineProject({
  test: {
    name: "editor",
    // Some tests lay out whole screens many times. They take a second or two, and several more on a busy machine.
    testTimeout: 60_000,
    environment: "happy-dom",
    // A style sheet is empty in a test, but for one that is asked for as it is written, to check its colors.
    css: { include: [/\.css\?raw$/] },
    include: ["src/**/*.test.{ts,tsx}", "config/**/*.test.ts"],
    // The English comes before anything that says something as it is loaded.
    setupFiles: ["@satd/language/english", "src/test/setup.ts"],
  },
}));
