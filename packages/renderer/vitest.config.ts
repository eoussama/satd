import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "renderer",
    // Some tests go through thousands of cases or whole pictures. They take a second or two, and several more on a busy machine.
    testTimeout: 20_000,
    include: ["test/**/*.test.ts"],
  },
});
