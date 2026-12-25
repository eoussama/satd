import { mergeConfig } from "vite";
import { defineProject } from "vitest/config";

import viteConfig from "./vite.config.ts";



export default mergeConfig(viteConfig, defineProject({
  test: {
    name: "editor",
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["src/test/setup.ts"],
  },
}));
