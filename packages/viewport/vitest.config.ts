import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "viewport",
    // Some tests go through thousands of cases made by chance. They take a second or two, and several more on a busy machine.
    testTimeout: 20_000,
    include: ["test/**/*.test.ts"],
  },
});
