import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "dsl",
    // Some tests go through tens of thousands of cases. They take a second or two, and several more on a busy machine.
    testTimeout: 60_000,
    include: ["test/**/*.test.ts"],
    // What the packages say is said in English here, whatever the editor speaks.
    setupFiles: ["@satd/language/english"],
  },
});
