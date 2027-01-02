import { defineConfig } from "vitest/config";



/*
 * The tests that start the server as it is published. `pnpm test:e2e` builds it first.
 */
export default defineConfig({
  test: {
    name: "mcp-e2e",
    testTimeout: 60_000,
    setupFiles: ["@satd/language/english"],
    include: ["test/e2e/**/*.test.ts"],
  },
});
