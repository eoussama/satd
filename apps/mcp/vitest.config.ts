import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "mcp",
    // Most tests paint whole screens, and some hold one against another. They take a second or two, and several more on a busy machine.
    testTimeout: 60_000,
    // What is wrong with a screen is said in English here, as it is to an AI.
    setupFiles: ["@satd/language/english"],
    include: ["test/**/*.test.ts"],
    // These start the server as it is built, which is done for them: see vitest.e2e.config.ts.
    exclude: ["test/e2e/**"],
  },
});
