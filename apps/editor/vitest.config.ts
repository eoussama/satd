import { mergeConfig } from "vite";
import { defineProject } from "vitest/config";

import viteConfig from "./vite.config.ts";



export default mergeConfig(viteConfig, defineProject({
  test: {
    name: "editor",
    // Some tests lay out whole screens many times. They take a second or two, and several more on a busy machine.
    testTimeout: 20_000,
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}", "config/**/*.test.ts"],
    setupFiles: ["src/test/setup.ts"],
  },
}));
